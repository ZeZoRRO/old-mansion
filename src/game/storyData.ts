import type { CandidateItemId } from '../shared/protocol.ts';

export interface ClueDefinition {
  id: string;
  order: number;
  title: string;
  roomId: string;
  roomLabel: string;
  category: 'diary' | 'photo' | 'document';
  imagePath: string;
  position: [number, number, number];
  summary: string;
  fullText: string;
}

export interface KeyDefinition {
  id: string;
  name: string;
  roomId: string;
  roomLabel: string;
  imagePath?: string;
  position: [number, number, number];
  unlocksLabel: string;
}

export interface CandidateItemDefinition {
  id: CandidateItemId;
  name: string;
  iconPath: string;
  roomId: string;
  roomLabel: string;
  defaultPosition: [number, number, number];
  description: string;
  isCorrect: boolean;
}

export interface UvMarkDefinition {
  id: string;
  roomId: string;
  roomLabel: string;
  position: [number, number, number];
  rotationY: number;
  wallMounted: boolean;
  label: string;
  message: string;
}

export interface SpiritBoxPrompt {
  id: string;
  question: string;
  answer: string;
  clueInsight: string;
}

export const CHEST_IMAGE_PATH = '/assets/props/chest.png';

export const ROOM_LABELS: Record<string, string> = {
  outdoor: 'Mansion Grounds',
  front_porch: 'Front Porch',
  hall_room: 'Hall Room',
  koridor_1f: '1st Floor Koridor',
  ruang_makan: 'Ruang Makan (Dining)',
  dapur: 'Dapur (Kitchen)',
  gudang_1f: '1st Floor Storage Room',
  ruang_studi: 'Ruang Studi (Study)',
  staircase: 'Main Staircase',
  koridor_2f: '2nd Floor Koridor',
  kamar_utama: 'Kamar Utama (Master Bedroom)',
  kamar_tamu: 'Kamar Tamu (Guest Bedroom)',
  kamar_mandi: 'Kamar Mandi (Bathroom)',
  ruang_santai: 'Ruang Santai (Lounge)',
  gudang_2f: '2nd Floor Upper Storage',
};

// FIVE MAIN INVESTIGATION CLUES
export const CLUE_DEFINITIONS: ClueDefinition[] = [
  {
    id: 'clue_old_diary',
    order: 1,
    title: 'The Old Diary',
    roomId: 'kamar_utama',
    roomLabel: 'Master Bedroom (2F)',
    category: 'diary',
    imagePath: '/assets/clues/clue_01_diary.png',
    position: [-8.7, 0.68 + 3.6, -11.1],
    summary: 'Describes the hurried relocation day and the family’s belief that Banette was packed.',
    fullText:
      'SEPTEMBER 18 — RELOCATION DAY\nThe movers from Hoenn Express Relocations arrived before dawn. Everyone was rushing to catch the Slateport ferry.\n\nOur daughter Hana kept asking if her little zipper-mouthed companion had been loaded into the truck. The foreman swore all the toy crates from the upstairs room were already sealed inside the van.\n\nWe drove away believing Banette was safe with our luggage.',
  },
  {
    id: 'clue_family_photo',
    order: 2,
    title: 'The Family Photograph',
    roomId: 'hall_room',
    roomLabel: 'Hall Room (1F)',
    category: 'photo',
    imagePath: '/assets/clues/clue_02_family_photo.png',
    position: [0.0, 0.84, 7.2],
    summary: 'Shows a smiling family and their child holding a cheerful Banette beside the fireplace.',
    fullText:
      'A framed vintage photograph resting on the Hall Room table.\n\nIn the warmth of this home, a young girl smiles brightly beside her parents—hugging a purple doll Pokémon with a neat gold zipper grin. Written on the back in faded ink:\n"Hana & Banette — Forever Best Friends."',
  },
  {
    id: 'clue_forgotten_friend_photo',
    order: 3,
    title: 'The Forgotten Friend Photograph',
    roomId: 'kamar_tamu',
    roomLabel: 'Guest Bedroom (2F)',
    category: 'photo',
    imagePath: '/assets/clues/clue_03_forgotten_friend.png',
    position: [2.0, 0.68 + 3.6, -11.2],
    summary: 'A Polaroid left on the nightstand showing Banette peeking shyly while hiding upstairs.',
    fullText:
      'A worn photograph tucked under the bedside lamp.\n\nHana is hugging Banette tightly while moving boxes sit stacked nearby. Scrawled along the worn back:\n"Found you hiding upstairs again! Don’t hide too well when the movers come tomorrow, silly."',
  },
  {
    id: 'clue_moving_inventory',
    order: 4,
    title: 'The Moving Service Inventory',
    roomId: 'gudang_1f',
    roomLabel: 'Storage Room (1F)',
    category: 'document',
    imagePath: '/assets/clues/clue_04_moving_inventory.png',
    position: [-6.5, 1.04, 8.2],
    summary: 'Proves the moving crew carelessly skipped checking the upstairs rooms before departure.',
    fullText:
      'MOVING SERVICE — CHECKLIST #408\nChecked: Living Room, Dining Room, Kitchen, Master Bedroom, Guest Room, Study Room, Storage Room.\n\nCircled hastily in red ink at the bottom:\n"Did we check the upstairs rooms?"\nForeman signed off anyway to make the Slateport ferry.',
  },
  {
    id: 'clue_melody_note',
    order: 5,
    title: 'The Favorite Melody Note',
    roomId: 'ruang_studi',
    roomLabel: 'Study Room (1F)',
    category: 'document',
    imagePath: '/assets/clues/clue_05_favorite_melody.png',
    position: [8.8, 0.82, 8.0],
    summary: 'Reveals that playing their familiar song always calms Banette when it grows upset.',
    fullText:
      'A torn parchment note resting on the study desk beside a hand-drawn Banette smile:\n\n"Whenever Banette becomes upset, I play our little song. It always makes her smile again."\n\nBeneath the margin note: "Locked the keepsake safely inside the 2nd-floor Upper Storage chest before the move—bring it back to the 2F Lounge table."',
  },
];

export const SECRET_PHONE_NOTE = {
  id: 'secret_phone_note',
  title: "Owner's Forwarding Phone Number",
  roomLabel: 'Kitchen (Dapur)',
  imagePath: '/assets/secrets/refrigerator_note.png',
  phoneNumber: '090-1234-5678',
  fullText:
    'A parchment note pinned with a blue magnet to the kitchen refrigerator:\n\n"Call me when everything is ready. We will come back for our little friend.\n♥ 090-1234-5678"\n\nForwarding address: Hana & Family — Lilycove Harbor Apt 4B.',
};

export const KEY_DEFINITIONS: KeyDefinition[] = [
  {
    id: 'key_storage',
    name: 'Rusty Storage Key',
    roomId: 'ruang_makan',
    roomLabel: 'Ruang Makan (Dining)',
    position: [-4.2, 0.85, -7.5],
    unlocksLabel: '1st Floor Storage Room (Gudang)',
  },
  {
    id: 'key_attic',
    name: 'Brass Upper Storage Key',
    roomId: 'kamar_utama',
    roomLabel: 'Master Bedroom (2F)',
    position: [-1.5, 0.9 + 3.6, -11.2],
    unlocksLabel: '2nd Floor Upper Storage Room',
  },
  {
    id: 'key_chest',
    name: 'Antique Brass Chest Key',
    roomId: 'kamar_tamu',
    roomLabel: 'Guest Bedroom (2F)',
    imagePath: '/assets/props/chest_key.png',
    position: [8.6, 0.52 + 3.6, -5.2],
    unlocksLabel: 'Locked Chest in 2nd Floor Upper Storage',
  },
];

// ALL 12 CANDIDATE ITEMS FOR BANETTE'S FAVORITE OBJECT PUZZLE
// Note: `isCorrect` is strictly internal logic and NEVER displayed in UI.
export const CANDIDATE_ITEMS: CandidateItemDefinition[] = [
  {
    id: 'music_box',
    name: 'Antique Wooden Music Box',
    iconPath: '/assets/items/music_box.png',
    roomId: 'gudang_2f',
    roomLabel: '2nd Floor Upper Storage (Chest)',
    defaultPosition: [7.1, 4.13, 10.2],
    description:
      'A finely carved mahogany music box lined in crimson velvet. A brass ballerina spins above a wound cylinder beside a Poké Ball emblem.',
    isCorrect: true,
  },
  {
    id: 'pokeball',
    name: 'Classic Poké Ball',
    iconPath: '/assets/items/pokeball.png',
    roomId: 'gudang_1f',
    roomLabel: '1st Floor Storage Room',
    defaultPosition: [-9.0, 0.81, 6.2],
    description:
      'A scuffed standard Poké Ball left atop a storage crate. Its release button is stiff with dust.',
    isCorrect: false,
  },
  {
    id: 'pikachu_plush',
    name: 'Pikachu Plush Doll',
    iconPath: '/assets/items/pikachu_plush.png',
    roomId: 'ruang_santai',
    roomLabel: '2nd Floor Lounge',
    defaultPosition: [-4.2, 4.36, 6.25],
    description:
      'A soft yellow Pikachu plushie propped against the velvet Lounge sofa cushions.',
    isCorrect: false,
  },
  {
    id: 'scarf',
    name: 'Red Poké-Pattern Scarf',
    iconPath: '/assets/items/scarf.png',
    roomId: 'hall_room',
    roomLabel: 'Hall Room (1F)',
    defaultPosition: [-0.75, 0.81, 7.25],
    description:
      'A warm crimson knitted scarf patterned with white Poké Ball emblems along its fringed ends.',
    isCorrect: false,
  },
  {
    id: 'family_photo_item',
    name: 'Framed Childhood Photo',
    iconPath: '/assets/items/family_photo_item.png',
    roomId: 'ruang_makan',
    roomLabel: 'Dining Room (1F)',
    defaultPosition: [-3.0, 0.81, -7.6],
    description:
      'A weathered sepia portrait in a carved wooden frame showing two young Trainers and a smiling Pikachu.',
    isCorrect: false,
  },
  {
    id: 'diary_item',
    name: 'Blue Buckled Diary',
    iconPath: '/assets/items/diary_item.png',
    roomId: 'ruang_studi',
    roomLabel: 'Study Room (1F)',
    defaultPosition: [8.85, 0.79, 8.75],
    description:
      'A navy leather-bound journal fastened with a brass Poké Ball clasp on the study desk.',
    isCorrect: false,
  },
  {
    id: 'gameboy',
    name: 'Crimson Handheld Console',
    iconPath: '/assets/items/gameboy.png',
    roomId: 'kamar_tamu',
    roomLabel: 'Guest Bedroom (2F)',
    defaultPosition: [6.5, 4.13, -9.8],
    description:
      'A pocket-sized red retro handheld game console left on the guest bed. Its monochrome screen shows a Poké Ball.',
    isCorrect: false,
  },
  {
    id: 'flower_bouquet',
    name: 'Pressed Flower Bouquet',
    iconPath: '/assets/items/flower_bouquet.png',
    roomId: 'ruang_makan',
    roomLabel: 'Dining Room (1F)',
    defaultPosition: [-5.5, 0.81, -7.5],
    description:
      'Daisies and pink blossoms wrapped in pale paper and tied with a satin ribbon.',
    isCorrect: false,
  },
  {
    id: 'teddy_bear',
    name: 'Ribboned Teddy Bear',
    iconPath: '/assets/items/teddy_bear.png',
    roomId: 'gudang_2f',
    roomLabel: '2nd Floor Upper Storage',
    defaultPosition: [2.8, 4.61, 10.8],
    description:
      'A plush brown teddy bear wearing a neat red bow tie, perched atop an oak storage barrel.',
    isCorrect: false,
  },
  {
    id: 'clothing',
    name: 'Lavender Pleated Dress',
    iconPath: '/assets/items/clothing.png',
    roomId: 'kamar_utama',
    roomLabel: 'Master Bedroom (2F)',
    defaultPosition: [-5.2, 4.16, -9.5],
    description:
      'A child-sized lilac dress with a crisp white collar and ribbon bow laid neatly across the bed.',
    isCorrect: false,
  },
  {
    id: 'hat',
    name: 'Hoenn Trainer Cap',
    iconPath: '/assets/items/hat.png',
    roomId: 'dapur',
    roomLabel: 'Kitchen (1F)',
    defaultPosition: [9.35, 0.91, -7.2],
    description:
      'A red-and-white Trainer cap emblazoned with a green league emblem, forgotten on the kitchen counter.',
    isCorrect: false,
  },
  {
    id: 'lunch_box',
    name: 'Pastel Poké Lunch Box',
    iconPath: '/assets/items/lunch_box.png',
    roomId: 'dapur',
    roomLabel: 'Kitchen (1F)',
    defaultPosition: [6.0, 0.91, -11.35],
    description:
      'A hinged pink-and-cream bento box stamped with a Poké Ball latch on the kitchen counter.',
    isCorrect: false,
  },
];

export const CANDIDATE_ITEM_MAP: Record<CandidateItemId, CandidateItemDefinition> = Object.fromEntries(
  CANDIDATE_ITEMS.map((item) => [item.id, item])
) as Record<CandidateItemId, CandidateItemDefinition>;

export function getCandidateItemLabel(id: CandidateItemId | null): string {
  if (!id) return '';
  return CANDIDATE_ITEM_MAP[id]?.name ?? id;
}

export const UV_MARK_DEFINITIONS: UvMarkDefinition[] = [
  {
    id: 'uv_hall_steps',
    roomId: 'hall_room',
    roomLabel: 'Hall Room',
    position: [-2.6, 0.03, 5.2],
    rotationY: 0,
    wallMounted: false,
    label: 'Small Doll Footprints',
    message: 'Tiny footprints pace back and forth by the front door, as if waiting for someone to return.',
  },
  {
    id: 'uv_study_wall',
    roomId: 'ruang_studi',
    roomLabel: 'Study Room',
    position: [9.82, 1.55, 5.5],
    rotationY: -Math.PI / 2,
    wallMounted: true,
    label: 'Scratched Message: "YOU LEFT ME"',
    message: 'Etched into the study wall: "WHY DID YOU LEAVE WITHOUT ME?"',
  },
  {
    id: 'uv_bath_mirror',
    roomId: 'kamar_mandi',
    roomLabel: 'Bathroom',
    position: [9.78, 5.15, -1.8],
    rotationY: -Math.PI / 2,
    wallMounted: true,
    label: 'Mirror Residue: "I HID TOO LONG"',
    message: 'Faint words fogged across the glass: "I ONLY HID FOR A GAME... COME BACK."',
  },
  {
    id: 'uv_santai_table',
    roomId: 'ruang_santai',
    roomLabel: 'Lounge Room',
    position: [-4.2, 3.63, 9.6],
    rotationY: 0,
    wallMounted: false,
    label: 'Lullaby Tear Stains',
    message: 'Spectral footprints circle the small Lounge table—waiting to hear the melody again.',
  },
];

export const SPIRIT_BOX_RESPONSES: SpiritBoxPrompt[] = [
  {
    id: 'sb_who',
    question: 'Why are you still inside this house?',
    answer: '"...I waited... in the dark... nobody came back..."',
    clueInsight: 'Banette believes it was left behind on purpose during the move.',
  },
  {
    id: 'sb_why_angry',
    question: 'Why do you attack people who enter?',
    answer: '"...Strangers... broke my home... where is Hana?..."',
    clueInsight: 'Its hostility comes from heartbreak and loneliness, not malice.',
  },
  {
    id: 'sb_peace',
    question: 'What brings you comfort?',
    answer: '"...The wooden box... play our song... in the lounge..."',
    clueInsight: 'Carry the right keepsake to the 2nd-floor Lounge table and play its song.',
  },
];
