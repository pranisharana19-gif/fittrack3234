import type { Exercise } from './exercises';
import photo189 from '@/assets/exercise-189.jpg.asset.json';
import photo235 from '@/assets/exercise-235.jpg.asset.json';
import photo314 from '@/assets/exercise-314.jpg.asset.json';
import photo423 from '@/assets/exercise-423.jpg.asset.json';
import photo441 from '@/assets/exercise-441.jpg.asset.json';
import photo501 from '@/assets/exercise-501.jpg.asset.json';
import photo549 from '@/assets/exercise-549.jpg.asset.json';
import photo562 from '@/assets/exercise-562.jpg.asset.json';
import photo598 from '@/assets/exercise-598.jpg.asset.json';
import photo599 from '@/assets/exercise-599.jpg.asset.json';
import photo636 from '@/assets/exercise-636.jpg.asset.json';
import photo655 from '@/assets/exercise-655.jpg.asset.json';
import photo683 from '@/assets/exercise-683.jpg.asset.json';
import photo695 from '@/assets/exercise-695.jpg.asset.json';
import photo996 from '@/assets/exercise-996.jpg.asset.json';
import photo1302 from '@/assets/exercise-1302.jpg.asset.json';
import photo1376 from '@/assets/exercise-1376.jpg.asset.json';
import photo1438 from '@/assets/exercise-1438.jpg.asset.json';
import photo1465 from '@/assets/exercise-1465.jpg.asset.json';
import photo1523 from '@/assets/exercise-1523.jpg.asset.json';
import photo1602 from '@/assets/exercise-1602.jpg.asset.json';
import photo1683 from '@/assets/exercise-1683.jpg.asset.json';
import photo1740 from '@/assets/exercise-1740.jpg.asset.json';
import photo1772 from '@/assets/exercise-1772.jpg.asset.json';
import photo1809 from '@/assets/exercise-1809.jpg.asset.json';
import photo1970 from '@/assets/exercise-1970.jpg.asset.json';
import photo2543 from '@/assets/exercise-2543.jpg.asset.json';
import photo2740 from '@/assets/exercise-2740.jpg.asset.json';
import photo2747 from '@/assets/exercise-2747.jpg.asset.json';

// Exact English-name matches reviewed against wger. No fuzzy or muscle-group matching.
// Source: free-exercise-db, distributed under the Unlicense.
const photos: Record<number, { name: string; url: string; sourceId: string }> = {
  189: { name: "Deficit Deadlift", url: photo189.url, sourceId: "Deficit_Deadlift" },
  235: { name: "Flutter Kicks", url: photo235.url, sourceId: "Flutter_Kicks" },
  314: { name: "Isometric Wipers", url: photo314.url, sourceId: "Isometric_Wipers" },
  423: { name: "Muscle up", url: photo423.url, sourceId: "Muscle_Up" },
  441: { name: "Overhead Squat", url: photo441.url, sourceId: "Overhead_Squat" },
  501: { name: "Ring Dips", url: photo501.url, sourceId: "Ring_Dips" },
  549: { name: "Seated Triceps Press", url: photo549.url, sourceId: "Seated_Triceps_Press" },
  562: { name: "Shotgun Row", url: photo562.url, sourceId: "Shotgun_Row" },
  598: { name: "Smith Machine Close-grip Bench Press", url: photo598.url, sourceId: "Smith_Machine_Close-Grip_Bench_Press" },
  599: { name: "Snatch", url: photo599.url, sourceId: "Snatch" },
  636: { name: "Superman", url: photo636.url, sourceId: "Superman" },
  655: { name: "Tricep Dumbbell Kickback", url: photo655.url, sourceId: "Tricep_Dumbbell_Kickback" },
  683: { name: "Power Clean", url: photo683.url, sourceId: "Power_Clean" },
  695: { name: "V-Bar Pulldown", url: photo695.url, sourceId: "V-Bar_Pulldown" },
  996: { name: "Mountain climbers", url: photo996.url, sourceId: "Mountain_Climbers" },
  1302: { name: "JM Press", url: photo1302.url, sourceId: "JM_Press" },
  1376: { name: "Recumbent Bike", url: photo1376.url, sourceId: "Recumbent_Bike" },
  1438: { name: "Clean", url: photo1438.url, sourceId: "Clean" },
  1465: { name: "Spider Curl", url: photo1465.url, sourceId: "Spider_Curl" },
  1523: { name: "Sled Push", url: photo1523.url, sourceId: "Sled_Push" },
  1602: { name: "Dumbbell Scaption", url: photo1602.url, sourceId: "Dumbbell_Scaption" },
  1683: { name: "Zottman curl", url: photo1683.url, sourceId: "Zottman_Curl" },
  1740: { name: "Single Leg Glute Bridge", url: photo1740.url, sourceId: "Single_Leg_Glute_Bridge" },
  1772: { name: "Reverse crunch", url: photo1772.url, sourceId: "Reverse_Crunch" },
  1809: { name: "Reverse Hyperextension", url: photo1809.url, sourceId: "Reverse_Hyperextension" },
  1970: { name: "Kettlebell sumo high pull", url: photo1970.url, sourceId: "Kettlebell_Sumo_High_Pull" },
  2543: { name: "Wrist circles", url: photo2543.url, sourceId: "Wrist_Circles" },
  2740: { name: "Wrist Roller", url: photo2740.url, sourceId: "Wrist_Roller" },
  2747: { name: "Rope Climb", url: photo2747.url, sourceId: "Rope_Climb" },
};

export function exerciseImage(exercise: Pick<Exercise, 'id' | 'name' | 'image'>) {
  if (exercise.image) return { url: exercise.image, source: 'wger', sourceUrl: `https://wger.de/en/exercise/${exercise.id}/` };
  const photo = photos[exercise.id];
  if (!photo || photo.name.toLowerCase() !== exercise.name.toLowerCase()) return null;
  return { url: photo.url, source: 'Free Exercise DB', sourceUrl: `https://github.com/yuhonas/free-exercise-db/blob/main/exercises/${photo.sourceId}/1.jpg` };
}
