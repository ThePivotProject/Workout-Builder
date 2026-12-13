export const muscles = {
  delts: ['Deltoids', 'The deltoids raise the upper arm and help stabilize the shoulder under load.', 'Dumbbell overhead press'],
  chest: ['Pectorals', 'The pectorals draw the upper arm toward the chest and contribute to pressing.', 'Push-up'],
  core: ['Abdominals', 'The abdominal muscles help control trunk position and transfer force between the upper and lower body.', 'Dead bug'],
  arms: ['Biceps and triceps', 'The biceps bend the elbow and the triceps straighten it.', 'Close-grip push-up'],
  quads: ['Quadriceps', 'The quadriceps straighten the knee and help control the descent during squats and landings.', 'Split squat'],
  calves: ['Calves', 'The calf muscles point the foot and help control the ankle during walking, running and jumping.', 'Single-leg calf raise'],
  back: ['Upper back', 'Upper-back muscles move and stabilize the shoulder blades and help control posture during athletic movement.', 'Chest-supported dumbbell row'],
  lats: ['Latissimus dorsi (lats)', 'The lats extend, adduct and internally rotate the upper arm. They contribute to force transfer and arm control in throwing and swinging; their contribution varies by movement phase.', 'Single-arm lat pulldown'],
  glutes: ['Glutes', 'The glutes extend the hip and help stabilize the pelvis during single-leg work.', 'Single-leg glute bridge'],
  hamstrings: ['Hamstrings', 'The hamstrings bend the knee, extend the hip and help decelerate the leg during running.', 'Single-leg Romanian deadlift'],
  adductors: ['Hip adductors', 'The inner-thigh muscles help control the leg and pelvis during wide steps, braking and rotation.', 'Lateral lunge'],
  hipflexors: ['Hip flexors', 'The iliopsoas and other hip flexors lift the thigh and support fast leg recovery.', 'Wall march'],
  cuff: ['Rotator cuff', 'Four deep shoulder muscles help center the upper arm in the socket during elevation, rotation and deceleration.', 'Prone W raise'],
  forearms: ['Forearm muscles', 'The forearm muscles support grip, wrist position and fine control of the ball, bat or glove.', 'Farmer carry'],
  rearDelts: ['Rear deltoid', 'The rear portion of the deltoid helps move the upper arm backward and supports shoulder control.', 'Band pull-apart'],
  lowback: ['Low-back muscles', 'The muscles around the lumbar spine help control trunk position as force transfers between the hips and upper body.', 'Bird dog'],
  gastrocnemius: ['Gastrocnemius', 'The larger, visible calf muscle crosses the knee and ankle and contributes to push-off and ankle control.', 'Standing calf raise'],
  soleus: ['Soleus', 'The deeper calf muscle helps control the ankle and support repeated ground contact, especially with the knee bent.', 'Seated calf raise'],
  serratus: ['Serratus anterior', 'Moves the shoulder blade around the rib cage and helps it rotate upward as the arm rises.', 'Scapular push-up'],
};

export const muscleLoad = {
  delts:['Build controlled pressing and reaching tolerance gradually.','Raising the shoulder toward the ear or leaning back may increase neck or upper-back effort.'],
  chest:['Progress pressing range and intensity gradually.','A flared rib cage or forward shoulder position can shift perceived work toward the front shoulder.'],
  core:['Progress holds and rotation from controlled to fast.','The ribs may lift or the pelvis may tip forward as the trunk tires; the low back may feel like it is taking more of the load.'],
  arms:['Build elbow flexion and extension strength before adding aggressive volume.','Rushed elbow action can make the shoulder or forearm feel like it is doing more work.'],
  quads:['Progress squatting, landing and braking from slow to fast at the athlete’s tolerance.','The knee may stay straighter while landing or braking. The hip or ankle may feel like it has to absorb more of the load.'],
  calves:['Progress calf raises, hops and running volume in separate steps.','Shortening push-off or rolling off the foot can make the shin, knee or hip feel more taxed.'],
  back:['Build rowing and shoulder-blade control before increasing high-intent volume.','Shrugging or bracing the neck can accompany fatigue around the shoulder blade.'],
  lats:['Build pulling strength through a comfortable range and progress throwing or swinging volume gradually.','The upper arm may feel less controlled during a throw or swing, but this can also reflect timing, fatigue, shoulder strength or trunk coordination.'],
  glutes:['Train controlled single-leg loading before progressing to fast or reactive reps.','The opposite hip may drop during single-leg loading, or the trunk may lean to keep balance. The outer hip, knee or low back may feel more taxed.'],
  hamstrings:['Progress hip hinges and running exposures, with recovery between fast sessions.','An athlete may shorten stride or shift extension toward the glutes or low back.'],
  adductors:['Build controlled lateral loading before adding deeper reach or sharper cuts.','Turning the foot or twisting the torso to avoid loading the hip may shift effort toward the knee or outer hip.'],
  hipflexors:['Progress marching toward fast thigh recovery without adding volume abruptly.','Arching the low back or hiking the hip can accompany difficulty lifting the thigh under control.'],
  cuff:['Progress easy throwing and shoulder strength before repeated high-intent throws.','The shoulder may hike or the arm path may change as it tires. The upper trap or outer shoulder may feel more taxed.'],
  forearms:['Build grip and wrist endurance and vary demands across batting, throwing and catching.','An athlete may overgrip or stiffen the elbow and feel more tension around the wrist or elbow.'],
  rearDelts:['Build shoulder-blade and rear-shoulder strength before increasing high-intent throwing volume.','The shoulder may drift forward or the arm path may change with fatigue.'],
  lowback:['Build trunk endurance with controlled movement and progress rotation and sprint loads gradually.','Rib flare, excessive arching or trunk lean may appear with fatigue; these patterns do not identify a specific weak muscle.'],
  gastrocnemius:['Progress calf strength and sprint contacts gradually, with recovery between high-speed sessions.','Push-off may lose stiffness or become less consistent as the calf tires.'],
  soleus:['Build bent-knee calf capacity and increase running volume in gradual steps.','An athlete may shorten ground contact or reduce ankle contribution as the lower leg tires.'],
  serratus:['Practice controlled shoulder-blade movement and progressively load overhead motion.','Excessive shrugging or rib flare can shift effort toward the neck or low back.'],
};

// Points denote approximate muscle regions on clothing, including deep groups.
export const athleteRegions = {
  front: {
    delts:[69,23], chest:[47,26], arms:[33,31], serratus:[64,34], core:[48,39],
    forearms:[73,43], lats:[66,35], hipflexors:[61,47], adductors:[44,53], quads:[59,57],
  },
  back: {
    cuff:[64,24], back:[44,31], lats:[61,37], glutes:[54,46], hamstrings:[43,59], calves:[57,76],
  },
};

// Approximate tap points for the clothed, sport-specific action figures.
// Labels are learning references, not diagnostic landmarks.
export const sportFigureRegions = {
  softball: {
    delts:[29,36,83,32], chest:[47,43,17,41], arms:[38,49,13,50], serratus:[52,50,84,47],
    core:[52,57,16,56], forearms:[70,49,86,52], hipflexors:[54,66,82,62], glutes:[43,68,16,70],
    adductors:[50,72,17,75], quads:[58,75,84,73], hamstrings:[43,76,16,79], calves:[71,86,85,89],
    cuff:[29,36,84,32], back:[53,43,84,41],
  },
  baseball: {
    delts:[49,30,81,28], chest:[42,35,17,34], arms:[34,36,13,38], serratus:[47,41,79,42],
    core:[44,49,15,48], forearms:[34,32,14,29], hipflexors:[51,57,83,57], glutes:[51,58,17,61],
    adductors:[54,66,18,66], quads:[59,72,84,73], hamstrings:[43,72,17,74], calves:[70,87,84,88],
    cuff:[49,29,81,27], back:[47,37,80,37],
  },
};

// Approximate markers on the sport-specific back views, over clothing.
export const sportBackRegions = {
  softball: { cuff:[64,24], back:[44,31], lats:[60,39], glutes:[54,46], hamstrings:[43,59], calves:[57,76] },
  baseball: { cuff:[64,24], back:[44,31], lats:[60,39], glutes:[54,46], hamstrings:[43,59], calves:[57,76] },
};

export const muscleCapacity = {
  delts:['Repeated arm lifts can feel slower or harder as capacity drops.','Build shoulder strength gradually before increasing overhead work.'],
  chest:['Repeated pressing or bringing the arm across the body can fatigue sooner.','Increase pressing and swing workload gradually and allow recovery between hard days.'],
  core:['Control of the trunk can fade during repeated rotation, changes of direction or force transfer.','Progress trunk strength and endurance before adding high-speed rotational volume.'],
  arms:['Repeated elbow bending or straightening can feel less powerful late in a set.','Gradually build elbow strength and avoid sudden jumps in repeated throws or pressing.'],
  quads:['The athlete may lose braking capacity or fatigue earlier in a squat, landing or rise.','Build lower-body strength before increasing hard landings or repeated deceleration.'],
  calves:['Push-off and repeated ground contacts can feel less springy, or tire sooner.','Build calf strength and spread increases in sprinting, hopping and running over time.'],
  back:['Upper-body pulling and control of the shoulder blade may fatigue earlier.','Build upper-back strength and allow recovery between demanding throwing days.'],
  lats:['Pulling, upper-arm control or repeated throwing may feel harder as the lats fatigue.','Build pulling strength and progress throwing and swinging exposure gradually; symptoms alone cannot identify a weak muscle.'],
  glutes:['The athlete may have less hip drive or lose single-leg stability under fatigue.','Progress hip strength and single-leg workload before increasing high-speed cuts and sprints.'],
  hamstrings:['Fast running or repeated hip extension can lose power and feel less controlled.','Build hamstring strength and reintroduce high-speed running progressively after time off.'],
  adductors:['Wide or lateral work can feel less stable as the inner thigh tires.','Build lateral strength gradually before increasing cut angle, speed or volume.'],
  hipflexors:['Lifting the thigh repeatedly can feel heavy as sprinting or footwork continues.','Build hip flexor capacity gradually and space hard speed sessions.'],
  cuff:['The shoulder may fatigue earlier during repeated throws or arm elevation.','Increase throwing intensity and volume separately. Follow age-appropriate throwing limits and recovery.'],
  forearms:['Grip endurance or fine hand control may fade during repeated swings, catches or throws.','Build grip workload gradually and allow recovery between intensive batting and throwing sessions.'],
  serratus:['Repeated reaching can feel heavier as shoulder-blade control tires.','Build capacity with controlled shoulder-blade exercises before increasing repeated overhead loading.'],
};

export const muscleEngagement = {
  delts:'In a light side raise, feel work on the outside of the shoulder. If the neck does most of the work, try a lighter load or shorter range.',
  chest:'In a wall push-up, feel the front of the chest work as you push away. The front of the shoulder should not pinch.',
  core:'In a dead bug, let out a slow breath and feel the abdomen firm up while you can still breathe.',
  arms:'A light curl brings effort to the front of the upper arm. A close-grip wall push-up brings it to the back.',
  quads:'In a supported split squat, feel effort across the front of the working thigh as you rise.',
  calves:'In a supported calf raise, feel the lower leg tighten behind the shin as the heel lifts.',
  back:'In a light supported row, feel effort between the shoulder blades, with little neck tension.',
  lats:'In a light single-arm pulldown, guide the elbow down toward the side of your ribs. Feel the side of the back under the armpit without leaning or shrugging.',
  glutes:'In a bridge, feel the backs of the hips tighten as you lift. Try a lower lift if the low back or hamstrings take over.',
  hamstrings:'In a heel-dig bridge, feel the backs of the thighs work as you press the heels gently into the floor.',
  adductors:'A light squeeze on a soft ball between the knees should feel like work along the inner thighs.',
  hipflexors:'In a supported march, lifting one knee gently may bring effort to the front crease of that hip.',
  cuff:'In low-effort external rotation with the elbow at your side, work may feel subtle at the back or side of the shoulder.',
  forearms:'Hold a light carry and feel the muscles below the elbow firm as you maintain a steady grip.',
  rearDelts:'In a light band pull-apart, feel the back of the shoulder work as the arms move outward. Keep the neck relaxed.',
  lowback:'In a bird dog, gently brace and reach without letting the low back arch or rotate.',
  gastrocnemius:'In a supported straight-knee calf raise, feel the larger upper calf tighten as the heel rises.',
  soleus:'In a supported bent-knee calf raise, feel the deeper lower calf work while the knee stays softly bent.',
  serratus:'In a wall press with a gentle extra reach, feel work along the side of the ribs under the arm.',
};

// The first two values anchor the marker to the illustrated region.
// The last two offset its text so adjacent labels remain legible.
export const stanceRegions = {
  'softball-pitching': {
    rearDelts:[54,29,78,27], forearms:[63,18,84,17], lats:[50,38,78,37], lowback:[48,47,18,45],
    hipflexors:[55,52,83,53], quads:[62,61,85,64], glutes:[45,59,17,58], hamstrings:[40,70,17,71], calves:[60,66,83,68],
    gastrocnemius:[36,82,16,80], soleus:[35,89,17,93],
  },
  pitching: {
    glutes:[52,63,79,64], quads:[61,73,23,74], calves:[34,88,15,88], core:[52,51,22,51],
    cuff:[57,34,80,31], serratus:[59,42,82,44], arms:[64,37,83,35], forearms:[75,46,86,49],
    back:[51,35,22,34], lats:[59,43,82,42],
  },
  hitting: {
    glutes:[62,61,82,62], adductors:[50,68,22,68], quads:[38,74,20,75],
    core:[50,50,22,50], chest:[49,39,22,38], forearms:[35,31,17,29],
    back:[46,38,20,37], lats:[59,43,83,42],
  },
  catching: {
    quads:[34,75,15,76], glutes:[65,64,84,65], adductors:[50,68,21,69],
    core:[50,49,21,48], cuff:[57,37,81,35], forearms:[41,53,17,52], lats:[59,43,83,42],
  },
  fielding: {
    quads:[34,72,15,73], glutes:[36,61,16,61], adductors:[52,69,83,70],
    core:[50,48,20,47], forearms:[56,58,83,58], calves:[30,87,14,88], lats:[59,42,83,41],
  },
};

// Each action uses a distinct sport pose; overlays mark approximate muscle regions on clothing.
export const sportMovementFigures = {
  softball: {
    pitching:{ image:'anatomy-softball-pitching.jpg', aspectRatio:3/4, sourceAspectRatio:1280/720, portraitCrop:true, regions:stanceRegions['softball-pitching'] },
    hitting:{ image:'anatomy-softball-hitting', regions:stanceRegions.hitting },
    fielding:{ image:'anatomy-softball-fielding', regions:stanceRegions.fielding },
    catching:{ image:'anatomy-softball-catching', regions:stanceRegions.catching },
  },
  baseball: {
    pitching:{ image:'anatomy-baseball-pitching', regions:stanceRegions.pitching },
    hitting:{ image:'anatomy-baseball-hitting', regions:stanceRegions.hitting },
    fielding:{ image:'anatomy-baseball-fielding', regions:stanceRegions.fielding },
    catching:{ image:'anatomy-baseball-catching', regions:stanceRegions.catching },
  },
  speed: {
    acceleration:{ image:'anatomy-speed-acceleration', regions:{
      glutes:[44,52,17,55], quads:[57,65,82,65], calves:[35,82,17,85], hipflexors:[60,51,82,49], core:[51,42,19,40],
    } },
    sprint:{ image:'anatomy-speed-sprint', regions:{
      hamstrings:[44,68,18,71], glutes:[45,51,18,54], calves:[68,82,84,84], hipflexors:[59,52,82,50], core:[52,39,20,38],
    } },
    cutting:{ image:'anatomy-speed-cutting', regions:{
      quads:[60,64,82,64], glutes:[45,52,18,55], adductors:[51,63,18,66], hamstrings:[43,69,18,72], calves:[34,82,17,85], core:[53,43,82,40],
    } },
  },
};

export const muscleLabels = {
  delts:'Deltoids', chest:'Pecs', arms:'Upper arm', serratus:'Serratus', core:'Core',
  forearms:'Forearm', hipflexors:'Hip flexors', adductors:'Adductors', quads:'Quads',
  cuff:'Rotator cuff', back:'Upper back', lats:'Lats', glutes:'Glutes', hamstrings:'Hamstrings', calves:'Calves',
  rearDelts:'Rear deltoid', lowback:'Low back', gastrocnemius:'Gastrocnemius', soleus:'Soleus',
};
