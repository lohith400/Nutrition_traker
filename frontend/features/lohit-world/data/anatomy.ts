import type { BodyRegionId, BodyRegionInfo, SubMuscleId, SubMuscleInfo } from '../types';

export const SUB_MUSCLES: Record<SubMuscleId, SubMuscleInfo> = {
  upper_chest: { id: 'upper_chest', name: 'Upper Chest', region: 'chest', anatomy: 'Pectoralis major (clavicular head)', action: 'Shoulder flexion & horizontal adduction', weeklyTarget: [6, 10] },
  mid_lower_chest: { id: 'mid_lower_chest', name: 'Mid & Lower Chest', region: 'chest', anatomy: 'Pectoralis major (sternocostal) & serratus', action: 'Horizontal adduction & depression', weeklyTarget: [8, 12] },
  lats: { id: 'lats', name: 'Lats', region: 'back', anatomy: 'Latissimus dorsi, teres major', action: 'Shoulder extension & adduction', weeklyTarget: [8, 14] },
  traps: { id: 'traps', name: 'Traps', region: 'back', anatomy: 'Trapezius (upper, middle, lower)', action: 'Scapular elevation, retraction & depression', weeklyTarget: [6, 12] },
  mid_back: { id: 'mid_back', name: 'Mid & Upper Back', region: 'back', anatomy: 'Rhomboids, mid/lower traps', action: 'Scapular retraction & horizontal pull', weeklyTarget: [8, 14] },
  lower_back: { id: 'lower_back', name: 'Lower Back', region: 'back', anatomy: 'Erector spinae, quadratus lumborum', action: 'Spinal extension & isometric bracing', weeklyTarget: [6, 10] },
  front_delts: { id: 'front_delts', name: 'Front Delts', region: 'shoulders', anatomy: 'Anterior deltoid', action: 'Shoulder flexion & horizontal adduction', weeklyTarget: [6, 10] },
  side_delts: { id: 'side_delts', name: 'Side Delts', region: 'shoulders', anatomy: 'Lateral deltoid', action: 'Glenohumeral abduction', weeklyTarget: [12, 20] },
  rear_delts: { id: 'rear_delts', name: 'Rear Delts', region: 'shoulders', anatomy: 'Posterior deltoid & rotator cuff', action: 'Horizontal abduction & external rotation', weeklyTarget: [10, 16] },
  biceps: { id: 'biceps', name: 'Biceps', region: 'arms', anatomy: 'Biceps brachii, brachialis', action: 'Elbow flexion & forearm supination', weeklyTarget: [10, 16] },
  triceps: { id: 'triceps', name: 'Triceps', region: 'arms', anatomy: 'Triceps brachii (long, lateral, medial)', action: 'Elbow extension & shoulder extension', weeklyTarget: [10, 16] },
  forearms: { id: 'forearms', name: 'Forearms & Grip', region: 'arms', anatomy: 'Brachioradialis, wrist flexors/extensors', action: 'Grip, wrist flexion/extension & pronation', weeklyTarget: [6, 12] },
  abs: { id: 'abs', name: 'Abs (Anterior Core)', region: 'core', anatomy: 'Rectus abdominis, transverse abdominis', action: 'Anti-extension & trunk flexion', weeklyTarget: [8, 14] },
  obliques: { id: 'obliques', name: 'Obliques', region: 'core', anatomy: 'External & internal obliques', action: 'Anti-lateral flexion & anti-rotation', weeklyTarget: [6, 12] },
  quads: { id: 'quads', name: 'Quadriceps', region: 'legs', anatomy: 'Rectus femoris, vastus lateralis/medialis/intermedius', action: 'Knee extension & hip flexion', weeklyTarget: [12, 20] },
  hamstrings: { id: 'hamstrings', name: 'Hamstrings', region: 'legs', anatomy: 'Biceps femoris, semitendinosus, semimembranosus', action: 'Hip extension & knee flexion', weeklyTarget: [10, 16] },
  glutes: { id: 'glutes', name: 'Glutes', region: 'legs', anatomy: 'Gluteus maximus, medius, minimus', action: 'Hip extension, abduction & external rotation', weeklyTarget: [10, 16] },
  calves: { id: 'calves', name: 'Calves', region: 'legs', anatomy: 'Gastrocnemius & soleus', action: 'Ankle plantarflexion', weeklyTarget: [10, 16] },
  neck_flexors: { id: 'neck_flexors', name: 'Neck', region: 'neck', anatomy: 'Sternocleidomastoid, scalenes, splenius', action: 'Controlled cervical flexion & stability', weeklyTarget: [4, 8] },
};

export const BODY_REGIONS: BodyRegionInfo[] = [
  { id: 'chest', name: 'Chest', tagline: 'Horizontal & incline pressing plus fly lines', subMuscles: ['upper_chest', 'mid_lower_chest'] },
  { id: 'back', name: 'Back', tagline: 'Vertical/horizontal pulls, traps & spinal erectors', subMuscles: ['lats', 'mid_back', 'traps', 'lower_back'] },
  { id: 'shoulders', name: 'Shoulders', tagline: '3D deltoid heads & scapular stability', subMuscles: ['front_delts', 'side_delts', 'rear_delts'] },
  { id: 'arms', name: 'Arms', tagline: 'Elbow flexors, extensors & forearm grip', subMuscles: ['biceps', 'triceps', 'forearms'] },
  { id: 'core', name: 'Core & Abs', tagline: 'Bracing, anti-rotation & trunk endurance', subMuscles: ['abs', 'obliques'] },
  {
    id: 'legs',
    name: 'Legs & Posterior Chain',
    tagline: 'Quads, hamstrings, glutes, calves & lower-back hinge bridge',
    subMuscles: ['quads', 'hamstrings', 'glutes', 'calves'],
    bridgeSubMuscles: ['lower_back'],
    bridgeNote: 'Posterior-chain bridge: heavy hinges (RDL, deadlifts, swings) heavily recruit Lower Back alongside Hamstrings & Glutes.',
  },
  { id: 'neck', name: 'Neck', tagline: 'Isometric cervical resilience', subMuscles: ['neck_flexors'] },
];

export const REGION_MAP: Record<BodyRegionId, BodyRegionInfo> = BODY_REGIONS.reduce(
  (acc, r) => {
    acc[r.id] = r;
    return acc;
  },
  {} as Record<BodyRegionId, BodyRegionInfo>
);

export const SUB_MUSCLE_LIST = Object.values(SUB_MUSCLES);
