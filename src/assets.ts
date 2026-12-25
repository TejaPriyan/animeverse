// Asset manifest: add new art here (and drop the file in public/assets/art) - no gameplay code changes needed.
export interface Asset { id: string; file: string; category: 'portrait' | 'scene' | 'group'; label: string; use: string }
export const ASSETS: Asset[] = [
  { id: 'scene-beach-pair', file: 'img_1791562562948_nfhi0k.jpg', category: 'scene', label: 'Sunset beach duo', use: 'Title screen, Sakura Coast cover' },
  { id: 'portrait-sakura-girl', file: 'img_1791562285792_5c62a2.jpg', category: 'portrait', label: 'Girl under cherry blossoms', use: 'Mika portrait/card' },
  { id: 'portrait-bunny-girl', file: 'img_1791562529692_ivlnvc.jpg', category: 'portrait', label: 'Bunny-ear festival girl', use: 'Hana portrait/card' },
  { id: 'portrait-chibi-girl', file: 'img_1791562490381_td6w5m.jpg', category: 'portrait', label: 'Chibi girl with grey companion', use: 'Nori portrait/card' },
  { id: 'portrait-astral-boy', file: 'img_1791562170797_vqtulc.jpg', category: 'portrait', label: 'Night explorer boy', use: 'Kai card (Astral Frontier)' },
  { id: 'portrait-moon-girl', file: 'img_1791562150107_zl2m8s.jpg', category: 'portrait', label: 'Starlit robed girl', use: 'Luna card (Celestia Realm)' },
  { id: 'portrait-yukata-girl', file: 'img_1791562140874_4lg37q.jpg', category: 'portrait', label: 'Girl in blue yukata', use: 'Yuzu card (Hoshimi Academy)' },
  { id: 'portrait-cat-white', file: 'img_1791562425673_unx7ot.jpg', category: 'portrait', label: 'White cat in garden', use: 'Mochi card (Bloomvale)' },
  { id: 'portrait-kitten', file: 'img_1791562412102_6nbno9.jpg', category: 'portrait', label: 'Red-eyed kitten', use: 'Future creature card' },
  { id: 'group-three-girls', file: 'img_1791562585729_8zrjbi.jpg', category: 'group', label: 'Three friends hugging', use: 'Friendship milestone scene' },
  { id: 'group-trio-chibi', file: 'img_1791562161154_ogefxy.jpg', category: 'group', label: 'Chibi trio', use: 'Unlock celebration' },
  { id: 'group-blond-twins', file: 'img_1791562135237_bkkl0l.jpg', category: 'group', label: 'Blond pair in kimono', use: 'Event scene' },
  { id: 'scene-garden-pair', file: 'img_1791562544771_u07hcu.jpg', category: 'scene', label: 'Garden pair', use: 'Bloomvale cover' },
  { id: 'scene-creatures-garden', file: 'img_1791562475935_5odz0a.jpg', category: 'scene', label: 'Garden creatures', use: 'Bloomvale collectibles' },
  { id: 'scene-pets-garden', file: 'img_1791562441779_mvp1mz.jpg', category: 'scene', label: 'Cat and dog', use: 'Bloomvale quest art' },
  { id: 'scene-park-pair', file: 'img_1791562399189_kksceq.jpg', category: 'scene', label: 'Park pair', use: 'Story illustration' },
  { id: 'scene-sakura-pair', file: 'img_1791562277574_wymk4s.jpg', category: 'scene', label: 'Chibi pair under sakura', use: 'Chapter cover' },
  { id: 'scene-classroom-pair', file: 'img_1791562257827_k3mrmn.jpg', category: 'scene', label: 'Classroom pair', use: 'Hoshimi Academy cover' },
  { id: 'scene-beach-pair2', file: 'img_1791562235533_t3ygfk.jpg', category: 'scene', label: 'Sunset beach pair', use: 'Title screen, Sakura Coast chapter card' },
  { id: 'scene-garden-handshake', file: 'img_1791562229208_9a65nn.jpg', category: 'scene', label: 'Garden handshake', use: 'Bloomvale chapter card, friendship scene' },
  { id: 'portrait-blue-chibi', file: 'img_1791562221564_edwrsn.jpg', category: 'portrait', label: 'Blue-haired chibi in garden', use: 'Aoi portrait/card' },
  { id: 'portrait-redbow-girl', file: 'img_1791562210790_46mhpb.jpg', category: 'portrait', label: 'Girl with red bow', use: 'Akari portrait/card' },
  { id: 'portrait-teal-girl', file: 'img_1791562205417_fze6w7.jpg', category: 'portrait', label: 'Teal-haired girl at dusk', use: 'Mizu portrait/card, Celestia chapter card' },
  { id: 'portrait-hood-boy', file: 'img_1791562193577_sjnnn2.jpg', category: 'portrait', label: 'Hooded boy', use: 'Sora portrait/card' },
  { id: 'portrait-fox-girl', file: 'img_1791562184155_8515j5.jpg', category: 'portrait', label: 'Fox-ear girl under the moon', use: 'Hoshi portrait/card' },
  { id: 'scene-scarf-pair', file: 'img_1791562099084_ydfc7q.jpg', category: 'scene', label: 'Scarf pair', use: 'Story illustration' },
];
// Not catalogued: img_1791562085398_fced6m.jpg (appears to depict a recognizable third-party character).
export const artUrl = (a: Asset) => `${import.meta.env.BASE_URL}assets/art/${a.file}`;
