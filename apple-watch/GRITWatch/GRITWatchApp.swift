import SwiftUI
import Security

private struct RunState: Decodable {
    let event: String
    let phase: String
    let started: String?
    let stopped: String?
}

private struct AuthResponse: Decodable {
    let access_token: String
    let refresh_token: String
}

private enum KeyStore {
    static let account = "grit-coach-refresh"

    static func save(_ value: String) {
        remove()
        let item: [String: Any] = [kSecClass as String: kSecClassGenericPassword,
            kSecAttrAccount as String: account,
            kSecAttrAccessible as String: kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly,
            kSecValueData as String: Data(value.utf8)]
        SecItemAdd(item as CFDictionary, nil)
    }

    static func load() -> String? {
        let query: [String: Any] = [kSecClass as String: kSecClassGenericPassword,
            kSecAttrAccount as String: account, kSecReturnData as String: true,
            kSecMatchLimit as String: kSecMatchLimitOne]
        var item: CFTypeRef?
        guard SecItemCopyMatching(query as CFDictionary, &item) == errSecSuccess,
              let data = item as? Data else { return nil }
        return String(data: data, encoding: .utf8)
    }

    static func remove() {
        SecItemDelete([kSecClass as String: kSecClassGenericPassword,
                       kSecAttrAccount as String: account] as CFDictionary)
    }
}

@MainActor
private final class WatchModel: ObservableObject {
    @Published var signedIn = false
    @Published var run: RunState?
    @Published var message = ""
    @Published var busy = false
    private var accessToken = ""
    private var pollTask: Task<Void, Never>?
    private var startTick: ContinuousClock.Instant?
    private let base = URL(string: "https://rarxvrtxpjurfcptfuxf.supabase.co")!
    private let publicKey = GRITConfig.publicKey

    private func request(_ path: String, body: [String: Any], authorized: Bool) async throws -> Data {
        var request = URLRequest(url: base.appendingPathComponent(path))
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.setValue(publicKey, forHTTPHeaderField: "apikey")
        if authorized { request.setValue("Bearer " + accessToken, forHTTPHeaderField: "Authorization") }
        request.httpBody = try JSONSerialization.data(withJSONObject: body)
        let (data, response) = try await URLSession.shared.data(for: request)
        guard let response = response as? HTTPURLResponse, (200..<300).contains(response.statusCode) else {
            throw NSError(domain: "GRIT", code: (response as? HTTPURLResponse)?.statusCode ?? 0,
                          userInfo: [NSLocalizedDescriptionKey: "Connection or sign-in failed. Try again."])
        }
        return data
    }

    private func authenticate(query: String, body: [String: Any], startPolling: Bool = true) async throws {
        var components = URLComponents(url: base.appendingPathComponent("auth/v1/token"), resolvingAgainstBaseURL: false)!
        components.queryItems = [URLQueryItem(name: "grant_type", value: query)]
        var request = URLRequest(url: components.url!)
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.setValue(publicKey, forHTTPHeaderField: "apikey")
        request.httpBody = try JSONSerialization.data(withJSONObject: body)
        let (data, response) = try await URLSession.shared.data(for: request)
        guard let response = response as? HTTPURLResponse, (200..<300).contains(response.statusCode) else {
            throw NSError(domain: "GRIT", code: (response as? HTTPURLResponse)?.statusCode ?? 0,
                          userInfo: [NSLocalizedDescriptionKey: "Coach sign-in failed. Check your details."])
        }
        let tokens = try JSONDecoder().decode(AuthResponse.self, from: data)
        accessToken = tokens.access_token
        KeyStore.save(tokens.refresh_token)
        signedIn = true
        message = ""
        if startPolling { beginPolling() }
    }

    func signIn(email: String, password: String) async {
        busy = true
        defer { busy = false }
        do { try await authenticate(query: "password", body: ["email": email, "password": password]) }
        catch { message = error.localizedDescription }
    }

    func restore() async {
        guard let refresh = KeyStore.load(), !signedIn else { return }
        do { try await authenticate(query: "refresh_token", body: ["refresh_token": refresh]) }
        catch { message = "Sign in again to connect." }
    }

    func signOut() {
        pollTask?.cancel()
        KeyStore.remove()
        accessToken = ""
        signedIn = false
        run = nil
        startTick = nil
        message = ""
    }

    private func rpc(_ op: String, event: String? = nil, elapsed: Int? = nil) async throws -> RunState? {
        var body: [String: Any] = ["op": op]
        if let event { body["event"] = event }
        if let elapsed { body["elapsed_cs"] = elapsed }
        do {
            let data = try await request("rest/v1/rpc/grit_watch", body: body, authorized: true)
            return try JSONDecoder().decode(RunState?.self, from: data)
        } catch let error as NSError where error.code == 401 {
            guard let refresh = KeyStore.load() else { throw error }
            try await authenticate(query: "refresh_token", body: ["refresh_token": refresh], startPolling: false)
            let data = try await request("rest/v1/rpc/grit_watch", body: body, authorized: true)
            return try JSONDecoder().decode(RunState?.self, from: data)
        }
    }

    private func beginPolling() {
        pollTask?.cancel()
        pollTask = Task {
            while !Task.isCancelled && signedIn {
                do {
                    run = try await rpc("status")
                    message = run == nil ? "Connect Apple Watch on the gym screen." : ""
                } catch {
                    run = nil
                    message = "Connection unavailable. Check the gym screen."
                }
                try? await Task.sleep(nanoseconds: 1_000_000_000)
            }
        }
    }

    func command(_ action: String) async {
        guard let run, !busy else { return }
        busy = true
        defer { busy = false }
        let tick = ContinuousClock().now
        let elapsed = action == "stop" ? startTick.map { start in
            let duration = start.duration(to: tick).components
            return max(1, Int(duration.seconds * 100 + duration.attoseconds / 10_000_000_000_000_000))
        } : nil
        do {
            self.run = try await rpc(action, event: run.event, elapsed: elapsed)
            if action == "start" { startTick = tick }
            if action == "stop" { startTick = nil }
            message = ""
        } catch { message = "Could not update timer. Check connection." }
    }
}

@main
struct GRITWatchApp: App {
    @StateObject private var model = WatchModel()
    var body: some Scene {
        WindowGroup { WatchView().environmentObject(model).task { await model.restore() } }
    }
}

private struct WatchView: View {
    @EnvironmentObject private var model: WatchModel
    @State private var email = ""
    @State private var password = ""
    var body: some View {
        ScrollView {
            VStack(spacing: 10) {
                Text("GRIT RUN").font(.headline)
                if !model.signedIn {
                    TextField("Coach email", text: $email).textInputAutocapitalization(.never)
                    SecureField("Password", text: $password)
                    Button("Sign in") { Task { await model.signIn(email: email, password: password); password = "" } }
                        .disabled(model.busy || email.isEmpty || password.isEmpty)
                } else {
                    if let run = model.run {
                        Text(run.phase == "ready" ? "Ready" : run.phase == "timing" ? "Running" : "Finished")
                            .font(.title3.bold())
                        if run.phase == "ready" {
                            Button("START") { Task { await model.command("start") } }
                                .tint(.green).disabled(model.busy)
                        } else if run.phase == "timing" {
                            Button("STOP") { Task { await model.command("stop") } }
                                .tint(.red).disabled(model.busy)
                        }
                    }
                    Button("Sign out") { model.signOut() }.font(.caption)
                }
                if !model.message.isEmpty { Text(model.message).font(.caption) }
            }
        }
    }
}
