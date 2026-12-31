import map from "@/components/home/city.json";
import { cn } from "@/lib/format";

/** Which close-up picture shows a place best: the one it's furthest from the edge of. */
export function shotOf([x, y]: number[]) {
  const room = map.stops.map(({ box }) => Math.min(x! - box[0]!, y! - box[1]!, box[0]! + map.close * 100 - x!, box[1]! + map.close * 100 - y!));
  const best = room.indexOf(Math.max(...room));
  return room[best]! > 4 ? best : -1;
}

/** A place on the campus map seen from close by, twice as wide as it's tall. */
export function PlaceView({ at, className, children }: { at: number[]; className?: string; children?: React.ReactNode }) {
  const shot = shotOf(at);
  const box = shot < 0 ? [0, 0] : map.stops[shot]!.box;
  const covers = shot < 0 ? 100 : map.close * 100;
  const wide = shot < 0 ? 9 : 4;
  const tall = (wide * map.height * 2) / map.width;
  // Puts the place in the middle, a little below centre.
  const put = (n: number, from: number, big: number, where: number) => Math.min(100, Math.max(0, ((big * ((n - from) / covers) - where) / (big - 1)) * 100));
  return (
    <div className={cn("place-view", className)} style={{ backgroundImage: `url("/city/${shot < 0 ? "campus" : map.stops[shot]!.id}.avif")`, backgroundSize: `${wide * 100}% auto`, backgroundPosition: `${put(at[0]!, box[0]!, wide, 0.5)}% ${put(at[1]!, box[1]!, tall, 0.55)}%` }}>
      {children}
    </div>
  );
}
