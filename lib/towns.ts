// Earthquake zone and design wind speed for Indian towns.
// Zones: IS 1893 (Part 1):2016, Annex E. The 2025 map with a Zone VI was withdrawn in March 2026, so these four zones apply again.
// Wind: IS 875 (Part 3), Annex A, basic wind speed at 10 m height in metres a second.
import type { ExposureLevel } from './engines/assessment';

export type Zone = 'II' | 'III' | 'IV' | 'V';
export interface Town { name: string; state: string; lat: number; lon: number; zone: Zone; wind: number | null }

const t = (name: string, state: string, lat: number, lon: number, zone: Zone, wind: number | null): Town => ({ name, state, lat, lon, zone, wind });
export const TOWNS: Town[] = [
  t('Agra', 'Uttar Pradesh', 27.18, 78.02, 'III', 47), t('Ahmedabad', 'Gujarat', 23.03, 72.59, 'III', 39), t('Ajmer', 'Rajasthan', 26.45, 74.64, 'II', 47),
  t('Almora', 'Uttarakhand', 29.6, 79.66, 'IV', 47), t('Amritsar', 'Punjab', 31.63, 74.87, 'IV', 47), t('Asansol', 'West Bengal', 23.68, 86.98, 'III', 47),
  t('Bareilly', 'Uttar Pradesh', 28.36, 79.42, 'III', 47), t('Bengaluru', 'Karnataka', 12.97, 77.59, 'II', 33), t('Bhopal', 'Madhya Pradesh', 23.25, 77.4, 'II', 39),
  t('Bhubaneswar', 'Odisha', 20.3, 85.82, 'III', 50), t('Bhuj', 'Gujarat', 23.25, 69.67, 'V', 50), t('Bikaner', 'Rajasthan', 28.02, 73.31, 'III', 47),
  t('Bokaro', 'Jharkhand', 23.67, 86.15, 'III', 47), t('Chandigarh', 'Chandigarh', 30.74, 76.79, 'IV', 47), t('Chennai', 'Tamil Nadu', 13.08, 80.27, 'III', 50),
  t('Chhatrapati Sambhajinagar', 'Maharashtra', 19.88, 75.34, 'II', 39), t('Coimbatore', 'Tamil Nadu', 11.02, 76.96, 'III', 39), t('Cuttack', 'Odisha', 20.46, 85.88, 'III', 50),
  t('Darbhanga', 'Bihar', 26.15, 85.9, 'V', 55), t('Darjeeling', 'West Bengal', 27.04, 88.26, 'IV', 47), t('Dehradun', 'Uttarakhand', 30.32, 78.03, 'IV', 47),
  t('Delhi', 'Delhi', 28.65, 77.23, 'IV', 47), t('Durgapur', 'West Bengal', 23.55, 87.32, 'III', 47), t('Gangtok', 'Sikkim', 27.33, 88.61, 'IV', 47),
  t('Gaya', 'Bihar', 24.8, 85, 'III', 39), t('Gorakhpur', 'Uttar Pradesh', 26.76, 83.37, 'IV', 47), t('Guwahati', 'Assam', 26.18, 91.75, 'V', 50),
  t('Hyderabad', 'Telangana', 17.38, 78.46, 'II', 44), t('Imphal', 'Manipur', 24.81, 93.94, 'V', 47), t('Jabalpur', 'Madhya Pradesh', 23.17, 79.95, 'III', 47),
  t('Jaipur', 'Rajasthan', 26.92, 75.79, 'II', 47), t('Jamshedpur', 'Jharkhand', 22.8, 86.19, 'II', 47), t('Jhansi', 'Uttar Pradesh', 25.46, 78.58, 'II', 47),
  t('Jodhpur', 'Rajasthan', 26.27, 73.01, 'II', 47), t('Kanpur', 'Uttar Pradesh', 26.46, 80.35, 'III', 47), t('Kochi', 'Kerala', 9.94, 76.26, 'III', null),
  t('Kohima', 'Nagaland', 25.67, 94.11, 'V', 44), t('Kolkata', 'West Bengal', 22.56, 88.36, 'III', 50), t('Kota', 'Rajasthan', 25.18, 75.84, 'II', null),
  t('Kozhikode', 'Kerala', 11.25, 75.78, 'III', 39), t('Kurnool', 'Andhra Pradesh', 15.83, 78.04, 'II', 39), t('Lucknow', 'Uttar Pradesh', 26.84, 80.92, 'III', 47),
  t('Ludhiana', 'Punjab', 30.91, 75.85, 'IV', 47), t('Madurai', 'Tamil Nadu', 9.92, 78.12, 'II', 39), t('Mandi', 'Himachal Pradesh', 31.71, 76.93, 'V', 39),
  t('Mangaluru', 'Karnataka', 12.92, 74.86, 'III', 39), t('Moradabad', 'Uttar Pradesh', 28.84, 78.78, 'IV', 47), t('Mumbai', 'Maharashtra', 19.07, 72.88, 'III', 44),
  t('Mysuru', 'Karnataka', 12.3, 76.64, 'II', 33), t('Nagpur', 'Maharashtra', 21.15, 79.08, 'II', 44), t('Nainital', 'Uttarakhand', 29.39, 79.45, 'IV', 47),
  t('Nashik', 'Maharashtra', 20, 73.79, 'III', 39), t('Nellore', 'Andhra Pradesh', 14.45, 79.99, 'III', 50), t('Panaji', 'Goa', 15.5, 73.83, 'III', 39),
  t('Patiala', 'Punjab', 30.33, 76.4, 'III', 47), t('Patna', 'Bihar', 25.59, 85.14, 'IV', 47), t('Puducherry', 'Puducherry', 11.93, 79.83, 'II', 50),
  t('Pune', 'Maharashtra', 18.52, 73.86, 'III', 39), t('Raipur', 'Chhattisgarh', 21.23, 81.63, 'II', 39), t('Rajkot', 'Gujarat', 22.29, 70.79, 'III', 39),
  t('Ranchi', 'Jharkhand', 23.34, 85.31, 'II', 39), t('Roorkee', 'Uttarakhand', 29.87, 77.89, 'IV', 39), t('Rourkela', 'Odisha', 22.26, 84.85, 'II', 39),
  t('Shillong', 'Meghalaya', 25.57, 91.88, 'V', null), t('Shimla', 'Himachal Pradesh', 31.1, 77.17, 'IV', 39), t('Solapur', 'Maharashtra', 17.67, 75.91, 'III', null),
  t('Srinagar', 'Jammu and Kashmir', 34.09, 74.81, 'V', 39), t('Surat', 'Gujarat', 21.2, 72.83, 'III', 44), t('Thane', 'Maharashtra', 19.2, 72.96, 'III', null),
  t('Thiruvananthapuram', 'Kerala', 8.49, 76.95, 'III', 39), t('Tiruchirappalli', 'Tamil Nadu', 10.82, 78.7, 'II', 47), t('Udaipur', 'Rajasthan', 24.57, 73.69, 'II', 47),
  t('Vadodara', 'Gujarat', 22.3, 73.21, 'III', 44), t('Varanasi', 'Uttar Pradesh', 25.32, 83.01, 'III', 47), t('Vijayawada', 'Andhra Pradesh', 16.51, 80.62, 'III', 50),
  t('Visakhapatnam', 'Andhra Pradesh', 17.69, 83.21, 'II', 50),
];

/** Distance over the ground in kilometres. */
export function km(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const r = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lon - a.lon) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
/** The listed town closest to a place, and how far away it is. The code publishes values for towns, not every address. */
export function nearestTown(p: { lat: number; lon: number }): { town: Town; km: number } {
  return TOWNS.map((town) => ({ town, km: km(p, town) })).sort((a, b) => a.km - b.km)[0];
}
export const ZONE_FACTOR: Record<Zone, number> = { II: 0.1, III: 0.16, IV: 0.24, V: 0.36 };
export const quakeLevel = (z: Zone): ExposureLevel => (z === 'II' ? 'low' : z === 'III' ? 'medium' : 'high');
export const windLevel = (ms: number | null): ExposureLevel => (ms === null || ms < 44 ? 'low' : ms < 50 ? 'medium' : 'high');
