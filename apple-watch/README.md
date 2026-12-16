# GRIT Run on Apple Watch

The watch app controls an active Grit Run through the coach's Supabase account. On the gym screen, trigger a Grit Run, choose the runner, and select **Connect Apple Watch**. Sign in to GRIT Watch with the verified coach account. The watch shows **Start** and **Stop** while the gym console is connected. The gym console displays and saves the result to the existing leaderboard.

The watch and the gym console need network access. Keep the coach console open during the run. The watch measures elapsed time with a continuous clock when both taps occur in the same app session. If the app restarts between taps, the server measures the interval. The gym console shows connection errors and retains the normal on-screen controls when watch mode is disconnected.

## Build and install

A Mac with Xcode, an Apple ID, and a paired iPhone and Apple Watch are required to sign and install the app. Install XcodeGen, run `xcodegen generate --spec apple-watch/project.yml` from the repository root, and open `apple-watch/GRITWatch.xcodeproj` in Xcode. Select a unique bundle identifier and the Apple Developer team in Signing & Capabilities. Choose the paired watch as the destination and run the GRITWatch scheme. TestFlight distribution additionally requires an Apple Developer Program membership and App Store Connect setup.

This repository contains the app source and a simulator build workflow. Device signing, installation, and a real watch-to-TV run require access to the owner's Apple account and devices.
