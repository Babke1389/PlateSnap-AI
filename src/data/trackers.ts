import type { IconName } from '../ui/Touch';

export type TrackerGroup = 'vitals' | 'body' | 'lifestyle' | 'labs';

export interface TrackerDef {
  id: string;
  name: string;
  group: TrackerGroup;
  unit: string;
  icon: IconName;
  color: string;
  dual?: { label1: string; label2: string };
  scale?: boolean; // 1–5 rating
  decimals?: number;
}

export const TRACKER_GROUPS: { id: TrackerGroup; label: string }[] = [
  { id: 'vitals', label: 'Vital Signs' },
  { id: 'body', label: 'Body Measurements' },
  { id: 'lifestyle', label: 'Lifestyle' },
  { id: 'labs', label: 'Lab Results' },
];

// The Health Catalog: things users can track over time in My Health.
export const TRACKERS: TrackerDef[] = [
  { id: 'heartRate', name: 'Heart Rate', group: 'vitals', unit: 'bpm', icon: 'heart-pulse', color: '#E44251' },
  { id: 'restingHeartRate', name: 'Resting Heart Rate', group: 'vitals', unit: 'bpm', icon: 'heart-outline', color: '#E44251' },
  { id: 'bloodPressure', name: 'Blood Pressure', group: 'vitals', unit: 'mmHg', icon: 'water-percent', color: '#F06A7C', dual: { label1: 'Systolic', label2: 'Diastolic' } },
  { id: 'bloodGlucose', name: 'Blood Glucose', group: 'vitals', unit: 'mg/dL', icon: 'water', color: '#F7863A' },
  { id: 'temperature', name: 'Body Temperature', group: 'vitals', unit: '°C', icon: 'thermometer', color: '#F5C242', decimals: 1 },
  { id: 'oxygen', name: 'Oxygen Saturation', group: 'vitals', unit: '%', icon: 'lungs', color: '#6BB6DB' },
  { id: 'bodyFat', name: 'Body Fat', group: 'body', unit: '%', icon: 'percent-outline', color: '#A06CF5', decimals: 1 },
  { id: 'waist', name: 'Waist', group: 'body', unit: 'cm', icon: 'tape-measure', color: '#2ED3A0', decimals: 1 },
  { id: 'hips', name: 'Hips', group: 'body', unit: 'cm', icon: 'tape-measure', color: '#2ED3A0', decimals: 1 },
  { id: 'chest', name: 'Chest', group: 'body', unit: 'cm', icon: 'tape-measure', color: '#2ED3A0', decimals: 1 },
  { id: 'arms', name: 'Arms', group: 'body', unit: 'cm', icon: 'arm-flex-outline', color: '#2ED3A0', decimals: 1 },
  { id: 'thighs', name: 'Thighs', group: 'body', unit: 'cm', icon: 'tape-measure', color: '#2ED3A0', decimals: 1 },
  { id: 'neck', name: 'Neck', group: 'body', unit: 'cm', icon: 'tape-measure', color: '#2ED3A0', decimals: 1 },
  { id: 'sleep', name: 'Sleep', group: 'lifestyle', unit: 'h', icon: 'sleep', color: '#7FA6F0', decimals: 1 },
  { id: 'mood', name: 'Mood', group: 'lifestyle', unit: '/5', icon: 'emoticon-happy-outline', color: '#F5C242', scale: true },
  { id: 'energy', name: 'Energy Level', group: 'lifestyle', unit: '/5', icon: 'lightning-bolt-outline', color: '#3FCF5B', scale: true },
  { id: 'stress', name: 'Stress Level', group: 'lifestyle', unit: '/5', icon: 'head-flash-outline', color: '#E44251', scale: true },
  { id: 'hunger', name: 'Hunger', group: 'lifestyle', unit: '/5', icon: 'food-drumstick-outline', color: '#F7863A', scale: true },
  { id: 'cholesterol', name: 'Total Cholesterol', group: 'labs', unit: 'mg/dL', icon: 'test-tube', color: '#F5C242' },
  { id: 'ldl', name: 'LDL Cholesterol', group: 'labs', unit: 'mg/dL', icon: 'test-tube', color: '#F7863A' },
  { id: 'hdl', name: 'HDL Cholesterol', group: 'labs', unit: 'mg/dL', icon: 'test-tube', color: '#3FCF5B' },
  { id: 'triglycerides', name: 'Triglycerides', group: 'labs', unit: 'mg/dL', icon: 'test-tube', color: '#A06CF5' },
  { id: 'hba1c', name: 'HbA1c', group: 'labs', unit: '%', icon: 'test-tube', color: '#E8467C', decimals: 1 },
  { id: 'ketones', name: 'Ketones', group: 'labs', unit: 'mmol/L', icon: 'test-tube', color: '#6BB6DB', decimals: 1 },
];

export function trackerById(id: string): TrackerDef | undefined {
  return TRACKERS.find((t) => t.id === id);
}
