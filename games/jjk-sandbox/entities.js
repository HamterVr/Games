// Characters, Enemies, Shikigami, Domains & Cursed Techniques — 1:1 port of characters.py & techniques.py
(function () {
  const { ARENA_HALF_SIZE, STATIC_YAW, pushInst } = window.JJKWorld;
  const TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);

  const PLAYABLE_CHARACTERS = [
    {
      id: "gojo",
      fkey: "F1",
      name: "Satoru Gojo",
      title: "Limitless & Six Eyes",
      theme_rgb: [135, 105, 255],
      sleeve_col: [0.10, 0.11, 0.16, 1.0],
      hand_col: [0.94, 0.82, 0.74, 1.0],
      aura_col: [0.35, 0.78, 1.0, 0.85],
      moves: [
        { key: "1", name: "Lapse: Blue", color: [45, 160, 255], cost: 18, cd: 2.6 },
        { key: "2", name: "Reversal: Red", color: [255, 52, 82], cost: 20, cd: 2.9 },
        { key: "3", name: "Hollow Purple", color: [192, 75, 255], cost: 36, cd: 5.2 },
        { key: "4", name: "Infinity / Float", color: [105, 240, 255], cost: 0, cd: 0.4 },
        { key: "5", name: "Unlimited Void", color: [225, 205, 255], cost: 50, cd: 13.0 },
        { key: "E", name: "Limitless Warp", color: [85, 200, 255], cost: 10, cd: 1.5 },
      ],
    },
    {
      id: "sukuna",
      fkey: "F2",
      name: "Ryomen Sukuna",
      title: "King of Curses • Shrine",
      theme_rgb: [255, 58, 78],
      sleeve_col: [0.86, 0.83, 0.79, 1.0],
      hand_col: [0.92, 0.76, 0.70, 1.0],
      aura_col: [1.0, 0.18, 0.28, 0.88],
      moves: [
        { key: "1", name: "Dismantle Net", color: [255, 75, 95], cost: 14, cd: 1.4 },
        { key: "2", name: "World-Cut Cleave", color: [255, 38, 68], cost: 22, cd: 2.8 },
        { key: "3", name: "Divine Flame", color: [255, 155, 35], cost: 38, cd: 5.5 },
        { key: "4", name: "King's Air-Step", color: [255, 95, 115], cost: 0, cd: 0.4 },
        { key: "5", name: "Malevolent Shrine", color: [215, 28, 52], cost: 50, cd: 13.5 },
        { key: "E", name: "Shrine Blitz", color: [255, 110, 120], cost: 12, cd: 1.6 },
      ],
    },
    {
      id: "yuji",
      fkey: "F3",
      name: "Yuji Itadori",
      title: "Black Flash • Awakened",
      theme_rgb: [245, 48, 82],
      sleeve_col: [0.12, 0.14, 0.22, 1.0],
      hand_col: [0.94, 0.79, 0.71, 1.0],
      aura_col: [0.95, 0.12, 0.24, 0.90],
      moves: [
        { key: "1", name: "Divergent Fist", color: [45, 215, 235], cost: 13, cd: 1.6 },
        { key: "2", name: "Black Flash", color: [240, 28, 58], cost: 22, cd: 2.8 },
        { key: "3", name: "Shrine Scissors", color: [255, 45, 92], cost: 28, cd: 4.0 },
        { key: "4", name: "Awakened Zone", color: [255, 55, 85], cost: 0, cd: 0.4 },
        { key: "5", name: "Soul Dismantle", color: [255, 35, 95], cost: 45, cd: 10.5 },
        { key: "E", name: "Crater Leap", color: [255, 125, 95], cost: 10, cd: 1.6 },
      ],
    },
    {
      id: "megumi",
      fkey: "F4",
      name: "Megumi Fushiguro",
      title: "Ten Shadows Technique",
      theme_rgb: [155, 105, 245],
      sleeve_col: [0.09, 0.11, 0.18, 1.0],
      hand_col: [0.93, 0.81, 0.74, 1.0],
      aura_col: [0.55, 0.28, 0.95, 0.88],
      moves: [
        { key: "1", name: "Nue (Thunder)", color: [190, 95, 255], cost: 18, cd: 2.4 },
        { key: "2", name: "Divine Dog Hunt", color: [125, 140, 185], cost: 19, cd: 2.6 },
        { key: "3", name: "Elephant Deluge", color: [95, 195, 255], cost: 34, cd: 4.8 },
        { key: "4", name: "Shadow Meld", color: [110, 85, 175], cost: 0, cd: 0.4 },
        { key: "5", name: "Shadow Garden", color: [145, 75, 235], cost: 50, cd: 13.0 },
        { key: "E", name: "Shadow Step", color: [130, 110, 210], cost: 10, cd: 1.5 },
      ],
    },
    {
      id: "yuta",
      fkey: "F5",
      name: "Yuta Okkotsu",
      title: "Queen of Curses • Copy",
      theme_rgb: [255, 105, 205],
      sleeve_col: [0.91, 0.92, 0.96, 1.0],
      hand_col: [0.94, 0.82, 0.75, 1.0],
      aura_col: [1.0, 0.28, 0.72, 0.90],
      moves: [
        { key: "1", name: "Thin Ice Breaker", color: [235, 135, 255], cost: 16, cd: 2.0 },
        { key: "2", name: "Rika Crush", color: [255, 65, 155], cost: 24, cd: 3.2 },
        { key: "3", name: "Pure Love Beam", color: [255, 95, 225], cost: 36, cd: 5.0 },
        { key: "4", name: "Rika Ring Aura", color: [255, 165, 235], cost: 0, cd: 0.4 },
        { key: "5", name: "Mutual Love", color: [255, 120, 195], cost: 50, cd: 13.0 },
        { key: "E", name: "Katana Flash", color: [255, 140, 215], cost: 10, cd: 1.4 },
      ],
    },
    {
      id: "kashimo",
      fkey: "F6",
      name: "Hajime Kashimo",
      title: "God of Lightning",
      theme_rgb: [72, 238, 255],
      sleeve_col: [0.85, 0.89, 0.94, 1.0],
      hand_col: [0.93, 0.80, 0.73, 1.0],
      aura_col: [0.22, 0.92, 1.0, 0.92],
      moves: [
        { key: "1", name: "Chain Lightning", color: [85, 235, 255], cost: 15, cd: 1.7 },
        { key: "2", name: "Nyoi Railgun", color: [55, 195, 255], cost: 20, cd: 2.6 },
        { key: "3", name: "EM Plasma Wave", color: [155, 120, 255], cost: 32, cd: 4.5 },
        { key: "4", name: "Beast Amber", color: [95, 250, 255], cost: 0, cd: 0.4 },
        { key: "5", name: "Raijin Storm", color: [120, 215, 255], cost: 50, cd: 13.0 },
        { key: "E", name: "Thunder Blink", color: [140, 245, 255], cost: 10, cd: 1.3 },
      ],
    },
    {
      id: "toji",
      fkey: "F7",
      name: "Toji Fushiguro",
      title: "Sorcerer Killer • Zero CE",
      theme_rgb: [195, 105, 245],
      sleeve_col: [0.09, 0.09, 0.12, 1.0],
      hand_col: [0.92, 0.78, 0.70, 1.0],
      aura_col: [0.78, 0.32, 0.95, 0.88],
      moves: [
        { key: "1", name: "Inverted Spear", color: [205, 145, 255], cost: 10, cd: 1.2 },
        { key: "2", name: "Playful Cloud", color: [245, 68, 95], cost: 18, cd: 2.4 },
        { key: "3", name: "1000-Mile Chain", color: [185, 195, 225], cost: 26, cd: 3.6 },
        { key: "4", name: "Zero-CE Instinct", color: [165, 240, 195], cost: 0, cd: 0.4 },
        { key: "5", name: "Heavenly Blitz", color: [225, 95, 255], cost: 40, cd: 10.0 },
        { key: "E", name: "Assassin Step", color: [195, 165, 245], cost: 8, cd: 1.0 },
      ],
    },
    {
      id: "todo",
      fkey: "F8",
      name: "Aoi Todo",
      title: "Boogie Woogie • 530K IQ",
      theme_rgb: [95, 185, 255],
      sleeve_col: [0.22, 0.18, 0.32, 1.0],
      hand_col: [0.92, 0.76, 0.68, 1.0],
      aura_col: [0.35, 0.75, 1.0, 0.90],
      moves: [
        { key: "1", name: "Boogie Woogie!", color: [85, 195, 255], cost: 12, cd: 1.3 },
        { key: "2", name: "Black Flash Kick", color: [245, 42, 75], cost: 22, cd: 2.8 },
        { key: "3", name: "Rock Clap Trap", color: [125, 215, 255], cost: 26, cd: 3.6 },
        { key: "4", name: "Takada Idol Zone", color: [255, 125, 215], cost: 0, cd: 0.4 },
        { key: "5", name: "Boogie Encore", color: [115, 225, 255], cost: 45, cd: 11.0 },
        { key: "E", name: "Clap Swap Dash", color: [95, 200, 255], cost: 10, cd: 1.3 },
      ],
    },
    {
      id: "choso",
      fkey: "F9",
      name: "Choso",
      title: "Death Painting • Blood",
      theme_rgb: [235, 42, 68],
      sleeve_col: [0.24, 0.08, 0.14, 1.0],
      hand_col: [0.92, 0.80, 0.76, 1.0],
      aura_col: [0.95, 0.10, 0.22, 0.92],
      moves: [
        { key: "1", name: "Supernova Orbs", color: [245, 48, 75], cost: 16, cd: 2.0 },
        { key: "2", name: "Blood Buzzsaw", color: [255, 75, 98], cost: 20, cd: 2.6 },
        { key: "3", name: "Piercing Blood", color: [220, 22, 48], cost: 28, cd: 4.0 },
        { key: "4", name: "Red Scale: Stack", color: [255, 62, 85], cost: 0, cd: 0.4 },
        { key: "5", name: "Wing King Storm", color: [255, 28, 62], cost: 46, cd: 11.0 },
        { key: "E", name: "Crimson Jet", color: [245, 85, 105], cost: 10, cd: 1.4 },
      ],
    },
    {
      id: "nanami",
      fkey: "F10",
      name: "Kento Nanami",
      title: "7:3 Ratio • Overtime",
      theme_rgb: [245, 198, 78],
      sleeve_col: [0.76, 0.68, 0.52, 1.0],
      hand_col: [0.93, 0.80, 0.72, 1.0],
      aura_col: [1.0, 0.82, 0.28, 0.90],
      moves: [
        { key: "1", name: "7:3 Ratio Strike", color: [250, 204, 65], cost: 14, cd: 1.6 },
        { key: "2", name: "Collapse!", color: [245, 158, 45], cost: 24, cd: 3.2 },
        { key: "3", name: "4x Black Flash", color: [245, 42, 72], cost: 32, cd: 4.5 },
        { key: "4", name: "Overtime Vow", color: [255, 215, 95], cost: 0, cd: 0.4 },
        { key: "5", name: "Ratio Cataclysm", color: [255, 190, 55], cost: 46, cd: 11.5 },
        { key: "E", name: "Tactical Lunge", color: [245, 210, 115], cost: 10, cd: 1.4 },
      ],
    },
    {
      id: "jogo_p",
      fkey: "F11",
      name: "Jogō (Disaster)",
      title: "Maximum Meteor & Volcano",
      theme_rgb: [255, 125, 35],
      sleeve_col: [0.58, 0.48, 0.34, 1.0],
      hand_col: [0.42, 0.36, 0.34, 1.0],
      aura_col: [1.0, 0.45, 0.08, 0.92],
      moves: [
        { key: "1", name: "Ember Insects", color: [255, 145, 45], cost: 16, cd: 2.0 },
        { key: "2", name: "Volcano Geysers", color: [255, 98, 28], cost: 22, cd: 2.8 },
        { key: "3", name: "Maximum: Meteor", color: [255, 68, 18], cost: 40, cd: 5.8 },
        { key: "4", name: "Volcanic Flight", color: [255, 165, 55], cost: 0, cd: 0.4 },
        { key: "5", name: "Iron Mountain", color: [255, 82, 24], cost: 50, cd: 13.0 },
        { key: "E", name: "Magma Surge", color: [255, 135, 48], cost: 10, cd: 1.4 },
      ],
    },
    {
      id: "hakari",
      fkey: "F12",
      name: "Kinji Hakari",
      title: "Idle Death Gamble • 777",
      theme_rgb: [52, 235, 155],
      sleeve_col: [0.22, 0.12, 0.28, 1.0],
      hand_col: [0.93, 0.79, 0.71, 1.0],
      aura_col: [0.20, 0.96, 0.58, 0.92],
      moves: [
        { key: "1", name: "SSR Pachinko", color: [75, 245, 165], cost: 14, cd: 1.6 },
        { key: "2", name: "3D Train Doors", color: [52, 225, 145], cost: 22, cd: 2.8 },
        { key: "3", name: "Fever Dropkick", color: [250, 215, 75], cost: 28, cd: 3.8 },
        { key: "4", name: "Rough CE Trait", color: [85, 250, 175], cost: 0, cd: 0.4 },
        { key: "5", name: "777 JACKPOT!", color: [55, 255, 165], cost: 50, cd: 12.5 },
        { key: "E", name: "Fever Vault", color: [115, 250, 185], cost: 10, cd: 1.3 },
      ],
    },
    {
      id: "mahito",
      fkey: "",
      name: "Mahito",
      title: "Idle Transfiguration • Soul",
      theme_rgb: [168, 118, 255],
      sleeve_col: [0.13, 0.15, 0.23, 1.0],
      hand_col: [0.76, 0.73, 0.77, 1.0],
      aura_col: [0.65, 0.34, 1.0, 0.92],
      moves: [
        { key: "1", name: "Soul Spike", color: [175, 120, 255], cost: 15, cd: 1.7 },
        { key: "2", name: "Body Repel Worm", color: [152, 95, 245], cost: 22, cd: 2.8 },
        { key: "3", name: "0.2s Black Flash", color: [245, 38, 82], cost: 28, cd: 3.8 },
        { key: "4", name: "Killing Spirit", color: [195, 145, 255], cost: 0, cd: 0.4 },
        { key: "5", name: "Self-Embodiment", color: [165, 105, 255], cost: 50, cd: 13.0 },
        { key: "E", name: "Soul Clone Dash", color: [185, 140, 255], cost: 10, cd: 1.4 },
      ],
    },
    {
      id: "kenjaku_p",
      fkey: "",
      name: "Kenjaku (Geto)",
      title: "Curse Manipulation • Uzumaki",
      theme_rgb: [198, 92, 255],
      sleeve_col: [0.12, 0.11, 0.16, 1.0],
      hand_col: [0.91, 0.78, 0.71, 1.0],
      aura_col: [0.78, 0.24, 0.98, 0.92],
      moves: [
        { key: "1", name: "Centipede Swarm", color: [185, 88, 255], cost: 15, cd: 1.8 },
        { key: "2", name: "Anti-Gravity", color: [225, 95, 255], cost: 22, cd: 2.9 },
        { key: "3", name: "Max: Uzumaki", color: [245, 58, 125], cost: 38, cd: 5.4 },
        { key: "4", name: "Manta Curse Fly", color: [195, 125, 255], cost: 0, cd: 0.4 },
        { key: "5", name: "Womb Profusion", color: [175, 55, 235], cost: 50, cd: 13.5 },
        { key: "E", name: "Curse Portal", color: [205, 130, 255], cost: 10, cd: 1.4 },
      ],
    },
    {
      id: "maki",
      fkey: "",
      name: "Maki Zenin",
      title: "Split Soul Katana • Zero CE",
      theme_rgb: [72, 238, 148],
      sleeve_col: [0.10, 0.13, 0.13, 1.0],
      hand_col: [0.92, 0.78, 0.70, 1.0],
      aura_col: [0.24, 0.95, 0.56, 0.90],
      moves: [
        { key: "1", name: "Split-Soul Wave", color: [72, 245, 155], cost: 10, cd: 1.2 },
        { key: "2", name: "Dragon-Bone Rush", color: [105, 255, 185], cost: 18, cd: 2.4 },
        { key: "3", name: "Sky Piledriver", color: [52, 225, 138], cost: 26, cd: 3.6 },
        { key: "4", name: "Air-Facet Sense", color: [135, 255, 195], cost: 0, cd: 0.4 },
        { key: "5", name: "Demon Slaughter", color: [62, 248, 152], cost: 40, cd: 10.2 },
        { key: "E", name: "Sonic Air-Step", color: [115, 250, 178], cost: 8, cd: 1.0 },
      ],
    },
    {
      id: "nobara",
      fkey: "",
      name: "Nobara Kugisaki",
      title: "Straw Doll • Resonance",
      theme_rgb: [255, 92, 148],
      sleeve_col: [0.11, 0.13, 0.21, 1.0],
      hand_col: [0.94, 0.81, 0.74, 1.0],
      aura_col: [1.0, 0.32, 0.58, 0.92],
      moves: [
        { key: "1", name: "Hairpin Nails", color: [255, 98, 155], cost: 14, cd: 1.6 },
        { key: "2", name: "Resonance!", color: [115, 185, 255], cost: 24, cd: 3.2 },
        { key: "3", name: "Rose Black Flash", color: [248, 38, 78], cost: 28, cd: 3.8 },
        { key: "4", name: "Floating Nails", color: [255, 135, 180], cost: 0, cd: 0.4 },
        { key: "5", name: "Hairpin Storm", color: [255, 78, 145], cost: 45, cd: 11.2 },
        { key: "E", name: "Nail Vault", color: [255, 145, 185], cost: 10, cd: 1.4 },
      ],
    },
    {
      id: "inumaki",
      fkey: "",
      name: "Toge Inumaki",
      title: "Cursed Speech • Snake Seal",
      theme_rgb: [188, 138, 255],
      sleeve_col: [0.12, 0.14, 0.22, 1.0],
      hand_col: [0.94, 0.82, 0.75, 1.0],
      aura_col: [0.74, 0.48, 1.0, 0.92],
      moves: [
        { key: "1", name: '"CRUSH!"', color: [185, 132, 255], cost: 16, cd: 1.9 },
        { key: "2", name: '"TWIST!"', color: [215, 120, 255], cost: 22, cd: 2.8 },
        { key: "3", name: '"EXPLODE!"', color: [255, 95, 165], cost: 30, cd: 4.0 },
        { key: "4", name: "Throat Medicine", color: [165, 225, 255], cost: 0, cd: 0.4 },
        { key: "5", name: '"DIE."', color: [235, 85, 255], cost: 48, cd: 12.0 },
        { key: "E", name: '"BLAST!" Jump', color: [198, 158, 255], cost: 10, cd: 1.4 },
      ],
    },
    {
      id: "uraume",
      fkey: "",
      name: "Uraume",
      title: "Ice Formation • Frost Calm",
      theme_rgb: [132, 236, 255],
      sleeve_col: [0.90, 0.92, 0.96, 1.0],
      hand_col: [0.95, 0.86, 0.82, 1.0],
      aura_col: [0.45, 0.92, 1.0, 0.92],
      moves: [
        { key: "1", name: "Frost Calm", color: [135, 238, 255], cost: 16, cd: 1.9 },
        { key: "2", name: "Icefall Rain", color: [98, 215, 255], cost: 22, cd: 2.8 },
        { key: "3", name: "Glacier Shatter", color: [175, 245, 255], cost: 30, cd: 4.0 },
        { key: "4", name: "Subzero Skate", color: [148, 242, 255], cost: 0, cd: 0.4 },
        { key: "5", name: "Whiteout Ice Age", color: [115, 232, 255], cost: 50, cd: 13.0 },
        { key: "E", name: "Glacier Surf", color: [165, 245, 255], cost: 10, cd: 1.3 },
      ],
    },
    {
      id: "higuruma",
      fkey: "",
      name: "Hiromi Higuruma",
      title: "Deadly Sentencing • Judge",
      theme_rgb: [255, 218, 92],
      sleeve_col: [0.11, 0.11, 0.14, 1.0],
      hand_col: [0.93, 0.80, 0.72, 1.0],
      aura_col: [1.0, 0.86, 0.30, 0.92],
      moves: [
        { key: "1", name: "Giant Gavel", color: [245, 205, 85], cost: 15, cd: 1.7 },
        { key: "2", name: "Gavel Grapple", color: [255, 185, 65], cost: 20, cd: 2.6 },
        { key: "3", name: "Execution Sword", color: [255, 242, 125], cost: 34, cd: 4.8 },
        { key: "4", name: "Judgeman Sword", color: [255, 228, 105], cost: 0, cd: 0.4 },
        { key: "5", name: "Sentencing Court", color: [255, 212, 78], cost: 50, cd: 13.0 },
        { key: "E", name: "Verdict Lunge", color: [255, 225, 135], cost: 10, cd: 1.4 },
      ],
    },
    {
      id: "mahoraga_p",
      fkey: "",
      name: "Divine Mahoraga",
      title: "Eight-Handled Adaptation",
      theme_rgb: [255, 212, 85],
      sleeve_col: [0.93, 0.92, 0.96, 1.0],
      hand_col: [0.94, 0.93, 0.97, 1.0],
      aura_col: [1.0, 0.84, 0.28, 0.94],
      moves: [
        { key: "1", name: "Extermination", color: [255, 225, 115], cost: 14, cd: 1.4 },
        { key: "2", name: "World-Cut Slash", color: [255, 245, 185], cost: 24, cd: 3.0 },
        { key: "3", name: "Titan Earthslam", color: [255, 195, 72], cost: 30, cd: 4.0 },
        { key: "4", name: "Dharma Wheel", color: [255, 218, 88], cost: 0, cd: 0.4 },
        { key: "5", name: "Total Adaptation", color: [255, 232, 115], cost: 48, cd: 11.8 },
        { key: "E", name: "Titan Bound", color: [255, 215, 105], cost: 10, cd: 1.4 },
      ],
    },
    {
      id: "heian_sukuna",
      fkey: "",
      name: "Heian Era Sukuna",
      title: "True Form • Four-Armed King",
      theme_rgb: [255, 48, 78],
      sleeve_col: [0.92, 0.89, 0.86, 1.0],
      hand_col: [0.88, 0.72, 0.66, 1.0],
      aura_col: [1.0, 0.16, 0.28, 0.95],
      moves: [
        { key: "1", name: "Kamutoke Vajra", color: [255, 218, 85], cost: 15, cd: 1.5 },
        { key: "2", name: "Chanted World-Cut", color: [255, 45, 82], cost: 26, cd: 2.8 },
        { key: "3", name: "Instant Kamino", color: [255, 145, 38], cost: 32, cd: 4.2 },
        { key: "4", name: "4-Arm Chant Aura", color: [255, 75, 105], cost: 0, cd: 0.4 },
        { key: "5", name: "True Shrine", color: [225, 24, 52], cost: 50, cd: 13.0 },
        { key: "E", name: "Heian Rush", color: [255, 95, 115], cost: 10, cd: 1.3 },
      ],
    },
    {
      id: "shinjuku_yuji",
      fkey: "",
      name: "Shinjuku Yuji",
      title: "Awakened • Shrine & Blood",
      theme_rgb: [255, 38, 88],
      sleeve_col: [0.10, 0.10, 0.14, 1.0],
      hand_col: [0.78, 0.14, 0.22, 1.0],
      aura_col: [1.0, 0.12, 0.32, 0.95],
      moves: [
        { key: "1", name: "Soul Scissors", color: [255, 62, 112], cost: 14, cd: 1.3 },
        { key: "2", name: "8x Black Flash", color: [255, 28, 68], cost: 24, cd: 2.8 },
        { key: "3", name: "Blood Supernova", color: [235, 25, 58], cost: 28, cd: 3.6 },
        { key: "4", name: "Blood Gauntlets", color: [255, 75, 105], cost: 0, cd: 0.4 },
        { key: "5", name: "Hometown Domain", color: [255, 142, 178], cost: 50, cd: 12.5 },
        { key: "E", name: "Awakened Bound", color: [255, 95, 85], cost: 8, cd: 1.2 },
      ],
    },
    {
      id: "takaba",
      fkey: "",
      name: "Fumihiko Takaba",
      title: "The Comedian • Reality Gag",
      theme_rgb: [255, 185, 55],
      sleeve_col: [0.96, 0.96, 0.98, 1.0],
      hand_col: [0.94, 0.80, 0.72, 1.0],
      aura_col: [1.0, 0.75, 0.22, 0.92],
      moves: [
        { key: "1", name: "Truck-Kun!", color: [115, 225, 255], cost: 15, cd: 1.6 },
        { key: "2", name: "Fanta Sea Wave", color: [255, 158, 42], cost: 20, cd: 2.4 },
        { key: "3", name: "Slapstick Smash", color: [255, 98, 205], cost: 26, cd: 3.2 },
        { key: "4", name: "No Red Paint!", color: [255, 224, 85], cost: 0, cd: 0.4 },
        { key: "5", name: "Manzai Stage", color: [255, 188, 72], cost: 50, cd: 12.5 },
        { key: "E", name: "Banana Slide", color: [255, 232, 92], cost: 8, cd: 1.2 },
      ],
    },
    {
      id: "mba_kashimo",
      fkey: "",
      name: "MBA Kashimo",
      title: "Mythic Beast Amber • God",
      theme_rgb: [95, 248, 255],
      sleeve_col: [0.14, 0.28, 0.36, 1.0],
      hand_col: [0.42, 0.95, 1.0, 1.0],
      aura_col: [0.28, 0.96, 1.0, 0.96],
      moves: [
        { key: "1", name: "Twin Amber Beam", color: [85, 245, 255], cost: 15, cd: 1.4 },
        { key: "2", name: "Thunder Roar", color: [165, 135, 255], cost: 22, cd: 2.4 },
        { key: "3", name: "X-Ray Vaporizer", color: [115, 255, 235], cost: 28, cd: 3.5 },
        { key: "4", name: "Lightning Flight", color: [95, 248, 255], cost: 0, cd: 0.4 },
        { key: "5", name: "Raijin Cataclysm", color: [145, 250, 255], cost: 50, cd: 12.5 },
        { key: "E", name: "Flash-Bolt Warp", color: [110, 245, 255], cost: 8, cd: 1.1 },
      ],
    },
  ];

  const SPECIAL_NPC_TYPES = ["mahoraga", "jogo", "mahito", "hanami", "toji", "kenjaku"];

  function dirToYawPitch(dx, dy, dz) {
    const len = Math.hypot(dx, dy, dz);
    if (len <= 1e-8) return [STATIC_YAW, 0];
    const nx = dx / len, ny = dy / len, nz = dz / len;
    return [Math.atan2(nz, nx), Math.asin(Math.max(-1, Math.min(1, ny)))];
  }

  function append3DBeam(buf, ax, ay, az, bx, by, bz, wx, wy, roll, col, emissive = 1.0) {
    const dx = bx - ax, dy = by - ay, dz = bz - az;
    const len = Math.hypot(dx, dy, dz);
    if (len <= 1e-5) return;
    const [yaw, pitch] = dirToYawPitch(dx, dy, dz);
    pushInst(
      buf,
      (ax + bx) * 0.5, (ay + by) * 0.5, (az + bz) * 0.5,
      wx, wy, len,
      yaw, pitch, roll,
      col[0], col[1], col[2], col[3] ?? 1.0,
      emissive
    );
  }

  function orthoBasis(nx, ny, nz) {
    const len = Math.hypot(nx, ny, nz);
    if (len <= 1e-8) { nx = 0; ny = 1; nz = 0; }
    else { nx /= len; ny /= len; nz /= len; }
    const rx = Math.abs(ny) < 0.9 ? 0 : 1;
    const ry = Math.abs(ny) < 0.9 ? 1 : 0;
    const rz = 0;
    let ux = ny * rz - nz * ry;
    let uy = nz * rx - nx * rz;
    let uz = nx * ry - ny * rx;
    const ul = Math.max(1e-8, Math.hypot(ux, uy, uz));
    ux /= ul; uy /= ul; uz /= ul;
    return [
      [ux, uy, uz],
      [ny * uz - nz * uy, nz * ux - nx * uz, nx * uy - ny * ux],
    ];
  }

  function append3DRing(buf, cx, cy, cz, nx, ny, nz, radius, thickness, col, segments = 12, spin = 0, emissive = 1.0) {
    if (radius <= 0.02) return;
    const [u, v] = orthoBasis(nx, ny, nz);
    let px = 0, py = 0, pz = 0, fx = 0, fy = 0, fz = 0;
    for (let i = 0; i <= segments; i++) {
      const ang = spin + (TAU * (i % segments)) / segments;
      const ca = Math.cos(ang), sa = Math.sin(ang);
      const x = cx + (u[0] * ca + v[0] * sa) * radius;
      const y = cy + (u[1] * ca + v[1] * sa) * radius;
      const z = cz + (u[2] * ca + v[2] * sa) * radius;
      if (i === 0) {
        fx = px = x; fy = py = y; fz = pz = z;
      } else {
        const tx = i === segments ? fx : x;
        const ty = i === segments ? fy : y;
        const tz = i === segments ? fz : z;
        append3DBeam(buf, px, py, pz, tx, ty, tz, thickness, thickness, 0, col, emissive);
        px = tx; py = ty; pz = tz;
      }
    }
  }

  // Transform local model offset (lx, ly, lz) where -Z faces heading h: forward=(cos h, 0, sin h), +X=(-sin h, 0, cos h)
  function localToWorld(ox, oy, oz, h, lx, ly, lz) {
    const ch = Math.cos(h), sh = Math.sin(h);
    return [
      ox + (-sh * lx - ch * lz),
      oy + ly,
      oz + (ch * lx - sh * lz),
    ];
  }

  // First-person sorcerer hands & technique hand-signs
  function appendFirstPersonHands(opaqueCubes, additiveCubes, charMeta, eye, fwd, right, up, bobPhase, animMode, animT, toggleActive) {
    const swayX = Math.cos(bobPhase * 0.5) * 0.018;
    const swayY = Math.abs(Math.sin(bobPhase)) * 0.016;
    const camPt = (f, r, u) => [
      eye[0] + fwd[0] * f + right[0] * (r + swayX) + up[0] * (u - swayY),
      eye[1] + fwd[1] * f + right[1] * (r + swayX) + up[1] * (u - swayY),
      eye[2] + fwd[2] * f + right[2] * (r + swayX) + up[2] * (u - swayY),
    ];

    const shL = camPt(0.24, -0.34, -0.34);
    const shR = camPt(0.24, 0.34, -0.34);
    let lf = 0.62, lr = -0.24, lu = -0.20;
    let rf = 0.64, rr = 0.24, ru = -0.19;

    if (["purple", "domain", "cleave", "piercing", "shadow_sign"].includes(animMode)) {
      lf = 0.62; lr = -0.06; lu = -0.13;
      rf = 0.63; rr = 0.06; ru = -0.12;
    } else if (animMode === "bow") {
      const pull = Math.min(1, animT * 2.2);
      lf = 0.76; lr = -0.05; lu = -0.09;
      rf = 0.52 - 0.14 * pull; rr = 0.14; ru = -0.10;
    } else if (animMode === "punch") {
      const th = Math.sin(Math.min(1, 3.8 * animT) * Math.PI);
      rf = 0.64 + 0.38 * th; rr = 0.18 - 0.15 * th; ru = -0.17 + 0.08 * th;
      lf = 0.54; lr = -0.25; lu = -0.22;
    } else if (animMode === "swingR") {
      const th = Math.sin(Math.min(1, 4.4 * animT) * Math.PI);
      rf = 0.64 + 0.34 * th; rr = 0.24 - 0.34 * th; ru = -0.19 + 0.10 * th;
      lf = 0.54; lr = -0.26; lu = -0.22;
    } else if (animMode === "swingL") {
      const th = Math.sin(Math.min(1, 4.4 * animT) * Math.PI);
      lf = 0.62 + 0.34 * th; lr = -0.24 + 0.32 * th; lu = -0.20 + 0.10 * th;
      rf = 0.56; rr = 0.25; ru = -0.22;
    } else if (animMode === "point") {
      rf = 0.74; rr = 0.10; ru = -0.11;
    }

    const hL = camPt(lf, lr, lu);
    const hR = camPt(rf, rr, ru);
    const [cyaw, cpitch] = dirToYawPitch(fwd[0], fwd[1], fwd[2]);

    append3DBeam(opaqueCubes, shL[0], shL[1], shL[2], hL[0], hL[1], hL[2], 0.085, 0.085, 0, charMeta.sleeve_col, 0);
    append3DBeam(opaqueCubes, shR[0], shR[1], shR[2], hR[0], hR[1], hR[2], 0.085, 0.085, 0, charMeta.sleeve_col, 0);

    if (charMeta.id === "yuji" || charMeta.id === "sukuna") {
      const wb = charMeta.id === "yuji" ? [0.78, 0.16, 0.22, 1] : [0.10, 0.08, 0.12, 1];
      const mL = [shL[0] * 0.22 + hL[0] * 0.78, shL[1] * 0.22 + hL[1] * 0.78, shL[2] * 0.22 + hL[2] * 0.78];
      const mR = [shR[0] * 0.22 + hR[0] * 0.78, shR[1] * 0.22 + hR[1] * 0.78, shR[2] * 0.22 + hR[2] * 0.78];
      append3DBeam(opaqueCubes, mL[0], mL[1], mL[2], hL[0], hL[1], hL[2], 0.092, 0.092, 0, wb, 0);
      append3DBeam(opaqueCubes, mR[0], mR[1], mR[2], hR[0], hR[1], hR[2], 0.092, 0.092, 0, wb, 0);
    }

    const hc = charMeta.hand_col;
    pushInst(opaqueCubes, hL[0], hL[1], hL[2], 0.088, 0.082, 0.105, cyaw, cpitch, 0, hc[0], hc[1], hc[2], 1, 0);
    pushInst(opaqueCubes, hR[0], hR[1], hR[2], 0.088, 0.082, 0.105, cyaw, cpitch, 0, hc[0], hc[1], hc[2], 1, 0);

    // Yuta's Cursed Katana in right hand + Rika's silver ring
    if (charMeta.id === "yuta") {
      const tip = camPt(rf + 0.62, rr - 0.16, ru + 0.34);
      const hilt = camPt(rf - 0.04, rr + 0.02, ru - 0.04);
      append3DBeam(opaqueCubes, hilt[0], hilt[1], hilt[2], hR[0], hR[1], hR[2], 0.036, 0.036, 0, [0.12, 0.10, 0.16, 1], 0);
      append3DBeam(opaqueCubes, hR[0], hR[1], hR[2], tip[0], tip[1], tip[2], 0.022, 0.045, 0.3, [0.92, 0.95, 1.0, 1], 0.5);
      append3DBeam(additiveCubes, hR[0], hR[1], hR[2], tip[0], tip[1], tip[2], 0.055, 0.085, 0.3, [1.0, 0.28, 0.76, 0.48], 1);
    } else if (charMeta.id === "kashimo") {
      const sA = camPt(rf - 0.22, rr + 0.10, ru - 0.18);
      const sB = camPt(rf + 0.55, rr - 0.08, ru + 0.22);
      append3DBeam(opaqueCubes, sA[0], sA[1], sA[2], sB[0], sB[1], sB[2], 0.034, 0.034, 0, [0.36, 0.22, 0.16, 1], 0);
      append3DBeam(additiveCubes, sA[0], sA[1], sA[2], sB[0], sB[1], sB[2], 0.068, 0.068, performance.now() * 0.01, [0.22, 0.92, 1.0, 0.45], 1);
    } else if (charMeta.id === "toji") {
      // Inverted Spear of Heaven (Right) + Playful Cloud (Left)
      const tipR = camPt(rf + 0.46, rr - 0.10, ru + 0.24);
      append3DBeam(opaqueCubes, hR[0], hR[1], hR[2], tipR[0], tipR[1], tipR[2], 0.028, 0.055, 0.25, [0.88, 0.90, 0.96, 1], 0.6);
      const tipL = camPt(lf + 0.42, lr + 0.08, lu + 0.20);
      append3DBeam(opaqueCubes, hL[0], hL[1], hL[2], tipL[0], tipL[1], tipL[2], 0.042, 0.042, -0.2, [0.78, 0.14, 0.22, 1], 0.3);
    } else if (charMeta.id === "nanami") {
      // Cloth-wrapped 7:3 Ratio Cleaver
      const tip = camPt(rf + 0.48, rr - 0.12, ru + 0.24);
      append3DBeam(opaqueCubes, hR[0], hR[1], hR[2], tip[0], tip[1], tip[2], 0.028, 0.072, 0.2, [0.92, 0.90, 0.84, 1], 0.4);
      append3DBeam(additiveCubes, hR[0], hR[1], hR[2], tip[0], tip[1], tip[2], 0.048, 0.095, 0.2, [1.0, 0.82, 0.25, 0.38], 1);
    } else if (charMeta.id === "mahito") {
      // Transfigured Soul Blades morphing from forearms
      const blLen = toggleActive ? 0.58 : 0.38;
      const tipR = camPt(rf + blLen, rr - 0.08, ru + 0.16);
      const tipL = camPt(lf + blLen * 0.85, lr + 0.08, lu + 0.14);
      append3DBeam(opaqueCubes, hR[0], hR[1], hR[2], tipR[0], tipR[1], tipR[2], 0.026, 0.068, 0.35, [0.68, 0.66, 0.76, 1], 0.5);
      append3DBeam(additiveCubes, hR[0], hR[1], hR[2], tipR[0], tipR[1], tipR[2], 0.052, 0.092, 0.35, [0.65, 0.32, 1.0, 0.45], 1);
      if (toggleActive) {
        append3DBeam(opaqueCubes, hL[0], hL[1], hL[2], tipL[0], tipL[1], tipL[2], 0.026, 0.068, -0.35, [0.68, 0.66, 0.76, 1], 0.5);
      }
    } else if (charMeta.id === "kenjaku_p") {
      // Swirling Extracted Curse Orb above left hand + Playful Cloud section in right
      const orb = camPt(lf + 0.12, lr + 0.04, lu + 0.15);
      pushInst(opaqueCubes, orb[0], orb[1], orb[2], 0.075, 0.075, 0.075, cyaw + performance.now() * 0.004, cpitch, 0.4, 0.05, 0.02, 0.09, 1, 1);
      append3DRing(additiveCubes, orb[0], orb[1], orb[2], fwd[0], fwd[1], fwd[2], 0.095, 0.018, [0.82, 0.25, 1.0, 0.85], 10, performance.now() * 0.008);
      const tipR = camPt(rf + 0.45, rr - 0.10, ru + 0.20);
      append3DBeam(opaqueCubes, hR[0], hR[1], hR[2], tipR[0], tipR[1], tipR[2], 0.040, 0.040, 0.2, [0.76, 0.14, 0.24, 1], 0.3);
    } else if (charMeta.id === "maki") {
      // Split Soul Katana (fur guard + jade soul-cutting blade)
      const guard = camPt(rf + 0.05, rr - 0.01, ru + 0.03);
      const tip = camPt(rf + 0.64, rr - 0.17, ru + 0.35);
      pushInst(opaqueCubes, guard[0], guard[1], guard[2], 0.095, 0.095, 0.045, cyaw, cpitch, 0, 0.95, 0.94, 0.92, 1, 0.2);
      append3DBeam(opaqueCubes, hR[0], hR[1], hR[2], tip[0], tip[1], tip[2], 0.022, 0.048, 0.3, [0.16, 0.18, 0.22, 1], 0.4);
      append3DBeam(additiveCubes, hR[0], hR[1], hR[2], tip[0], tip[1], tip[2], 0.050, 0.082, 0.3, [0.25, 0.98, 0.58, 0.52], 1);
    } else if (charMeta.id === "nobara") {
      // Jujutsu Iron Hammer (Right) + Orbiting Glowing Cursed Nails (Left)
      const hShaft = camPt(rf + 0.30, rr - 0.05, ru + 0.20);
      const hHeadA = camPt(rf + 0.35, rr - 0.11, ru + 0.17);
      const hHeadB = camPt(rf + 0.25, rr + 0.01, ru + 0.23);
      append3DBeam(opaqueCubes, hR[0], hR[1], hR[2], hShaft[0], hShaft[1], hShaft[2], 0.028, 0.028, 0, [0.36, 0.22, 0.14, 1], 0);
      append3DBeam(opaqueCubes, hHeadA[0], hHeadA[1], hHeadA[2], hHeadB[0], hHeadB[1], hHeadB[2], 0.062, 0.062, 0, [0.72, 0.75, 0.82, 1], 0.4);
      const spin = performance.now() * 0.005;
      for (let k = 0; k < 3; k++) {
        const a = spin + (k * TAU) / 3;
        const nA = camPt(lf + 0.08, lr + Math.cos(a) * 0.09, lu + 0.11 + Math.sin(a) * 0.07);
        const nB = camPt(lf + 0.22, lr + Math.cos(a) * 0.09, lu + 0.11 + Math.sin(a) * 0.07);
        append3DBeam(opaqueCubes, nA[0], nA[1], nA[2], nB[0], nB[1], nB[2], 0.016, 0.016, 0, [0.88, 0.90, 0.96, 1], 0.7);
        append3DBeam(additiveCubes, nA[0], nA[1], nA[2], nB[0], nB[1], nB[2], 0.036, 0.036, 0, [1.0, 0.32, 0.62, 0.65], 1);
      }
    } else if (charMeta.id === "inumaki") {
      // Snake & Fangs Cursed Speech Violet Seal Ring
      const seal = camPt(0.72, 0, -0.08);
      append3DRing(additiveCubes, seal[0], seal[1], seal[2], fwd[0], fwd[1], fwd[2], 0.11, 0.016, [0.78, 0.48, 1.0, 0.68], 12, performance.now() * 0.004);
    } else if (charMeta.id === "uraume") {
      // Subzero Frost Crystals around hands
      const fTip = camPt(rf + 0.22, rr - 0.04, ru + 0.10);
      append3DBeam(additiveCubes, hR[0], hR[1], hR[2], fTip[0], fTip[1], fTip[2], 0.045, 0.045, performance.now() * 0.006, [0.48, 0.94, 1.0, 0.65], 1);
      append3DRing(additiveCubes, hL[0], hL[1], hL[2], fwd[0], fwd[1], fwd[2], 0.095, 0.016, [0.55, 0.95, 1.0, 0.65], 8, -performance.now() * 0.005);
    } else if (charMeta.id === "higuruma") {
      if (toggleActive) {
        // Golden Blazing Cross Executioner's Sword!
        const tip = camPt(rf + 0.68, rr - 0.14, ru + 0.36);
        const cA = camPt(rf + 0.18, rr - 0.19, ru + 0.12);
        const cB = camPt(rf + 0.18, rr + 0.09, ru + 0.06);
        append3DBeam(opaqueCubes, hR[0], hR[1], hR[2], tip[0], tip[1], tip[2], 0.042, 0.058, 0.25, [1.0, 0.95, 0.62, 1], 1.0);
        append3DBeam(additiveCubes, hR[0], hR[1], hR[2], tip[0], tip[1], tip[2], 0.095, 0.115, 0.25, [1.0, 0.88, 0.28, 0.78], 1);
        append3DBeam(opaqueCubes, cA[0], cA[1], cA[2], cB[0], cB[1], cB[2], 0.045, 0.045, 0, [1.0, 0.94, 0.55, 1], 1.0);
        append3DBeam(additiveCubes, cA[0], cA[1], cA[2], cB[0], cB[1], cB[2], 0.088, 0.088, 0, [1.0, 0.85, 0.25, 0.72], 1);
      } else {
        // Judge's Gavel
        const gTop = camPt(rf + 0.36, rr - 0.06, ru + 0.22);
        const gL = camPt(rf + 0.42, rr - 0.14, ru + 0.19);
        const gR = camPt(rf + 0.30, rr + 0.02, ru + 0.25);
        append3DBeam(opaqueCubes, hR[0], hR[1], hR[2], gTop[0], gTop[1], gTop[2], 0.028, 0.028, 0, [0.34, 0.20, 0.12, 1], 0);
        append3DBeam(opaqueCubes, gL[0], gL[1], gL[2], gR[0], gR[1], gR[2], 0.075, 0.075, 0, [0.42, 0.24, 0.14, 1], 0.2);
        append3DBeam(additiveCubes, gL[0], gL[1], gL[2], gR[0], gR[1], gR[2], 0.085, 0.085, 0, [1.0, 0.85, 0.28, 0.32], 1);
      }
    } else if (charMeta.id === "mahoraga_p") {
      // Forearm-mounted Golden Sword of Extermination
      const sBack = camPt(rf - 0.10, rr + 0.04, ru - 0.05);
      const sTip = camPt(rf + 0.68, rr - 0.10, ru + 0.24);
      append3DBeam(opaqueCubes, sBack[0], sBack[1], sBack[2], sTip[0], sTip[1], sTip[2], 0.036, 0.082, 0.25, [0.98, 0.92, 0.65, 1], 0.9);
      append3DBeam(additiveCubes, sBack[0], sBack[1], sBack[2], sTip[0], sTip[1], sTip[2], 0.078, 0.135, 0.25, [1.0, 0.86, 0.28, 0.58], 1);
    }

    if (toggleActive || animMode) {
      const ac = charMeta.aura_col;
      const rl = performance.now() * 0.005;
      pushInst(additiveCubes, hL[0], hL[1], hL[2], 0.125, 0.12, 0.145, cyaw, cpitch, rl, ac[0], ac[1], ac[2], 0.36, 1);
      pushInst(additiveCubes, hR[0], hR[1], hR[2], 0.125, 0.12, 0.145, cyaw, cpitch, -rl, ac[0], ac[1], ac[2], 0.36, 1);
    }
  }

  // ---------- Enemy & Special Grade Rivals ----------
  class Enemy {
    constructor(x, z, floorY, archetype = "curse") {
      this.x = x;
      this.y = floorY;
      this.z = z;
      this.vx = 0;
      this.vy = 0;
      this.vz = 0;
      this.archetype = archetype;
      this.isSpecial = SPECIAL_NPC_TYPES.includes(archetype);
      this.maxHp = archetype === "mahoraga" ? 540 : this.isSpecial ? 280 : 85;
      this.hp = this.maxHp;
      this.heading = rand(0, TAU);
      this.targetHeading = this.heading;
      this.stateTimer = rand(1.0, 3.8);
      this.attackCd = rand(2.2, 4.8);
      this.walking = true;
      this.walkPhase = rand(0, TAU);
      this.ragdollTimer = 0;
      this.hitFlash = 0;
      this.domainStunned = false;
      this.alive = true;

      const t = Math.random();
      this.tint = t;
      if (archetype === "mahoraga") {
        this.displayName = "Mahoraga";
        this.speed = 4.9; this.scale = 1.66;
        this.bodyCol = [0.92, 0.91, 0.95]; this.limbCol = [0.12, 0.13, 0.20]; this.headCol = [0.94, 0.93, 0.97];
        this.eyeCol = [0.98, 0.82, 0.25]; this.auraCol = [1.0, 0.84, 0.28];
      } else if (archetype === "kenjaku") {
        this.displayName = "Kenjaku";
        this.speed = 4.3; this.scale = 1.16;
        this.bodyCol = [0.12, 0.11, 0.16]; this.limbCol = [0.78, 0.62, 0.18]; this.headCol = [0.90, 0.78, 0.70];
        this.eyeCol = [0.85, 0.25, 0.95]; this.auraCol = [0.75, 0.22, 0.95];
      } else if (archetype === "jogo") {
        this.displayName = "Jogō";
        this.speed = 3.8; this.scale = 1.15;
        this.bodyCol = [0.68, 0.58, 0.42]; this.limbCol = [0.20, 0.18, 0.18]; this.headCol = [0.42, 0.36, 0.33];
        this.eyeCol = [1.0, 0.82, 0.2]; this.auraCol = [1.0, 0.42, 0.10];
      } else if (archetype === "mahito") {
        this.displayName = "Mahito";
        this.speed = 4.1; this.scale = 1.12;
        this.bodyCol = [0.14, 0.16, 0.24]; this.limbCol = [0.76, 0.72, 0.74]; this.headCol = [0.80, 0.76, 0.78];
        this.eyeCol = [0.55, 0.85, 1.0]; this.auraCol = [0.62, 0.28, 0.95];
      } else if (archetype === "hanami") {
        this.displayName = "Hanami";
        this.speed = 3.3; this.scale = 1.34;
        this.bodyCol = [0.85, 0.83, 0.80]; this.limbCol = [0.58, 0.16, 0.18]; this.headCol = [0.85, 0.83, 0.80];
        this.eyeCol = [0.9, 0.15, 0.2]; this.auraCol = [0.35, 0.85, 0.45];
      } else if (archetype === "toji") {
        this.displayName = "Toji Fushiguro";
        this.speed = 6.2; this.scale = 1.18;
        this.bodyCol = [0.10, 0.10, 0.12]; this.limbCol = [0.86, 0.86, 0.88]; this.headCol = [0.90, 0.76, 0.68];
        this.eyeCol = [0.20, 0.88, 0.48]; this.auraCol = [0.75, 0.22, 0.35];
      } else {
        this.displayName = "Curse";
        this.speed = rand(2.5, 3.9); this.scale = rand(0.92, 1.18);
        this.bodyCol = [0.14 + 0.08 * t, 0.09 + 0.03 * t, 0.17 + 0.07 * (1 - t)];
        this.limbCol = [0.09, 0.07, 0.12]; this.headCol = this.bodyCol;
        this.eyeCol = [1.0, 0.18 + 0.16 * t, 0.32]; this.auraCol = [0.72, 0.24, 0.95];
      }
    }

    applyImpulse(ix, iy, iz, stun = 0.6) {
      const mult = this.isSpecial ? 0.68 : 1.0;
      this.vx += ix * mult;
      this.vy += iy * mult;
      this.vz += iz * mult;
      this.ragdollTimer = Math.max(this.ragdollTimer, stun * mult);
    }

    takeDamage(dmg) {
      this.hp -= dmg;
      this.hitFlash = 0.14;
      if (this.hp <= 0) this.alive = false;
    }

    update(dt, world, sparksOut, gRef = null) {
      this.hitFlash = Math.max(0, this.hitFlash - dt);
      if (this.domainStunned) return;

      if (this.ragdollTimer > 0) {
        this.ragdollTimer -= dt;
        this.vy -= 22.0 * dt;
        const damp = Math.max(0, 1 - 2.2 * dt);
        this.vx *= damp;
        this.vz *= damp;
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.z += this.vz * dt;
      } else {
        let chasingPlayer = false;
        let distToPlayer = 999;
        if (gRef && this.isSpecial) {
          distToPlayer = Math.hypot(gRef.camX - this.x, gRef.camZ - this.z);
          if (distToPlayer < 28.0) {
            chasingPlayer = true;
            this.walking = distToPlayer > 3.2;
            this.targetHeading = Math.atan2(gRef.camZ - this.z, gRef.camX - this.x);
            this.attackCd -= dt;
            if (this.attackCd <= 0 && distToPlayer < 13.5) {
              this.attackCd = this.archetype === "mahoraga" ? 3.2 : 4.2;
              this._performRivalSkill(gRef, distToPlayer);
            }
          }
        }

        if (!chasingPlayer) {
          this.stateTimer -= dt;
          if (this.stateTimer <= 0) {
            const lim = 56.5;
            if (Math.random() < 0.82) {
              this.walking = true;
              this.stateTimer = rand(1.8, 4.5);
              if (Math.abs(this.x) > lim - 8 || Math.abs(this.z) > lim - 8) {
                this.targetHeading = Math.atan2(-this.z, -this.x) + rand(-0.7, 0.7);
              } else {
                this.targetHeading = this.heading + rand(-2.1, 2.1);
              }
            } else {
              this.walking = false;
              this.stateTimer = rand(0.4, 1.2);
              this.targetHeading = this.heading + rand(-1, 1);
            }
          }
        }

        let diff = ((this.targetHeading - this.heading + Math.PI * 3) % TAU) - Math.PI;
        this.heading += diff * Math.min(1, 5.0 * dt);

        if (this.walking) {
          this.x += Math.cos(this.heading) * this.speed * dt;
          this.z += Math.sin(this.heading) * this.speed * dt;
          this.walkPhase += dt * this.speed * 3.1;
        }
        this.vy -= 22.0 * dt;
        this.y += this.vy * dt;
      }

      const r = 0.42 * this.scale;
      const h = 1.95 * this.scale;
      const col = world.resolveHorizontalCollision(this.x, this.y, this.y + h, this.z, r);
      this.x = col.x;
      this.z = col.z;
      if (this.y <= col.support) {
        this.y = col.support;
        if (this.vy < 0) this.vy = 0;
      }

      if (this.archetype === "jogo" && sparksOut && Math.random() < 0.25) {
        sparksOut.push(
          new SparkParticle(
            this.x + rand(-0.15, 0.15),
            this.y + 2.3 * this.scale,
            this.z + rand(-0.15, 0.15),
            rand(-1.2, 1.2), rand(1.5, 3.8), rand(-1.2, 1.2),
            0.09, [1.0, rand(0.35, 0.75), 0.1, 0.9], rand(0.25, 0.55), true, 2.0
          )
        );
      }
    }

    _performRivalSkill(g, distToPlayer) {
      if (this.archetype === "mahoraga") {
        // Adaptation Wheel Spin + Shockwave Slam!
        this.hp = Math.min(this.maxHp, this.hp + 35);
        g.sounds.play("thunder", 0.75, 0.15);
        g.rings.push(new RingWave3D(this.x, this.y + 0.35, this.z, 0, 1, 0, 0.8, 9.5, 0.22, [1.0, 0.85, 0.3], 0.34, 16));
        g.world.carveFloor(this.x, this.z, 5.2, 1.2, [0.35, 0.28, 0.12], true, 8);
        g.world.damageHousesSphere(this.x, this.y + 1.5, this.z, 6.2, 160, "repel");
        if (distToPlayer < 8.5) {
          g.addShake(0.35);
          g.velY = Math.max(g.velY, 8.5);
          g.onGround = false;
        }
      } else if (this.archetype === "jogo") {
        g.sounds.play("flame_boom", 0.65, 0.2);
        g.pillars.push(new FirePillar(this.x + Math.cos(this.heading) * 3.2, this.y, this.z + Math.sin(this.heading) * 3.2));
        g.rings.push(new RingWave3D(this.x, this.y + 0.3, this.z, 0, 1, 0, 0.6, 6.8, 0.18, [1.0, 0.45, 0.1], 0.3));
      } else if (this.archetype === "kenjaku") {
        g.sounds.play("blue_cast", 0.65, 0.2);
        g.rings.push(new RingWave3D(this.x, this.y + 0.3, this.z, 0, 1, 0, 6.8, 0.5, 0.2, [0.78, 0.22, 1.0], 0.3));
        g.world.carveFloor(this.x, this.z, 4.8, 1.1, [0.24, 0.08, 0.34], false, 6);
      } else if (this.archetype === "toji") {
        this.vx = Math.cos(this.heading) * 22;
        this.vz = Math.sin(this.heading) * 22;
        this.vy = 5.5;
        this.ragdollTimer = 0.24;
        g.sounds.play("slash", 0.7, 0.15);
        g.slashes.push(new SlashBlade3D(this.x, this.y + 1.2, this.z, Math.cos(this.heading), 0, Math.sin(this.heading), { width: 4.2, speed: 18, life: 0.18, dmg: 0 }));
      } else {
        g.rings.push(new RingWave3D(this.x, this.y + 0.3, this.z, 0, 1, 0, 0.5, 6.2, 0.16, this.auraCol, 0.28));
      }
    }

    appendToBuffers(opaqueCubes, additiveCubes, timeSec) {
      const s = this.scale;
      const h = this.heading;
      const jit = this.domainStunned ? Math.sin(timeSec * 55 + this.x) * 0.035 : 0;
      const ox = this.x + jit;
      const swing = this.domainStunned ? 0 : Math.sin(this.walkPhase) * 0.24;
      const bob = this.domainStunned ? 0 : Math.abs(Math.sin(this.walkPhase)) * 0.06;
      const oy = this.y + bob;
      const oz = this.z;

      const fc = (c) =>
        this.hitFlash > 0
          ? [Math.min(1, c[0] + 0.6), Math.min(1, c[1] + 0.5), Math.min(1, c[2] + 0.6)]
          : c;

      const box = (buf, lx, ly, lz, sx, sy, sz, col, pitch = 0, roll = 0, em = 0, alpha = 1) => {
        const [wx, wy, wz] = localToWorld(ox, oy, oz, h, lx * s, ly * s, lz * s);
        pushInst(buf, wx, wy, wz, sx * s, sy * s, sz * s, h, pitch, roll, col[0], col[1], col[2], alpha, em);
      };

      const bCol = fc(this.bodyCol);
      const lCol = fc(this.limbCol);
      const hCol = fc(this.headCol);
      const armCol = (this.archetype === "toji" || this.archetype === "mahoraga") ? fc(this.headCol) : lCol;

      // Legs, torso, arms, head
      box(opaqueCubes, -0.18, 0.38, -swing, 0.22, 0.76, 0.22, lCol);
      box(opaqueCubes, 0.18, 0.38, swing, 0.22, 0.76, 0.22, lCol);
      box(opaqueCubes, 0, 1.15, 0, 0.66, 0.82, 0.38, bCol);
      box(opaqueCubes, -0.46, 1.13, swing * 0.7, 0.19, 0.70, 0.19, armCol);
      box(opaqueCubes, 0.46, 1.13, -swing * 0.7, 0.19, 0.70, 0.19, armCol);
      box(opaqueCubes, 0, 1.79, 0, 0.44, 0.44, 0.44, hCol);

      if (this.archetype === "mahoraga") {
        // 4 Winged Head Plumes
        const ivory = [0.95, 0.94, 0.98];
        box(opaqueCubes, -0.28, 1.88, 0.18, 0.10, 0.16, 0.58, ivory, 0.3);
        box(opaqueCubes, 0.28, 1.88, 0.18, 0.10, 0.16, 0.58, ivory, 0.3);
        box(opaqueCubes, -0.24, 1.68, 0.22, 0.09, 0.13, 0.52, ivory, -0.15);
        box(opaqueCubes, 0.24, 1.68, 0.22, 0.09, 0.13, 0.52, ivory, -0.15);
        // Sword of Extermination on right forearm
        box(opaqueCubes, 0.52, 1.02, -0.52, 0.07, 0.13, 1.15, [0.98, 0.90, 0.62], 0, 0, 1);
        box(additiveCubes, 0.52, 1.02, -0.52, 0.13, 0.20, 1.22, [1.0, 0.85, 0.32], 0, 0, 1, 0.55);
        // Floating 8-Handle Dharma Wheel above head!
        const wy = oy + 2.42 * s;
        const wr = 0.68 * s;
        const wSpin = timeSec * 1.8;
        append3DRing(opaqueCubes, ox, wy, oz, 0, 1, 0, wr, 0.07 * s, [0.92, 0.75, 0.20, 1], 16, wSpin, 1);
        append3DRing(additiveCubes, ox, wy, oz, 0, 1, 0, wr, 0.12 * s, [1.0, 0.86, 0.28, 0.55], 16, wSpin, 1);
        for (let sp = 0; sp < 4; sp++) {
          const a = wSpin + (sp * Math.PI) / 4;
          const dx = Math.cos(a) * wr * 1.18, dz = Math.sin(a) * wr * 1.18;
          append3DBeam(opaqueCubes, ox - dx, wy, oz - dz, ox + dx, wy, oz + dz, 0.055 * s, 0.055 * s, 0, [0.92, 0.74, 0.18, 1], 1);
        }
      } else if (this.archetype === "kenjaku") {
        box(opaqueCubes, 0, 2.02, 0, 0.48, 0.10, 0.48, [0.06, 0.06, 0.09]);
        box(opaqueCubes, 0, 1.92, -0.225, 0.42, 0.035, 0.04, [0.45, 0.12, 0.18]);
        box(opaqueCubes, 0, 1.18, 0, 0.70, 0.36, 0.42, [0.85, 0.68, 0.18], 0, 0.25);
        box(opaqueCubes, -0.10, 1.80, -0.225, 0.09, 0.07, 0.04, this.eyeCol, 0, 0, 1);
        box(opaqueCubes, 0.10, 1.80, -0.225, 0.09, 0.07, 0.04, this.eyeCol, 0, 0, 1);
      } else if (this.archetype === "jogo") {
        box(opaqueCubes, 0, 1.54, 0, 0.76, 0.16, 0.46, [0.16, 0.15, 0.18]);
        box(opaqueCubes, 0, 2.08, 0, 0.34, 0.24, 0.34, [0.32, 0.24, 0.20]);
        box(additiveCubes, 0, 2.22, 0, 0.22, 0.10, 0.22, [1.0, 0.38, 0.06], 0, 0, 1, 0.92);
        box(opaqueCubes, 0, 1.80, -0.23, 0.13, 0.11, 0.04, [1.0, 0.82, 0.2], 0, 0, 1);
      } else if (this.archetype === "mahito") {
        const hair = [0.58, 0.74, 0.88];
        box(opaqueCubes, 0, 2.04, 0.02, 0.48, 0.12, 0.48, hair);
        box(opaqueCubes, 0, 1.82, 0.24, 0.46, 0.46, 0.10, hair);
        box(opaqueCubes, -0.24, 1.78, 0.04, 0.08, 0.38, 0.36, hair);
        box(opaqueCubes, 0.24, 1.78, 0.04, 0.08, 0.38, 0.36, hair);
        box(opaqueCubes, -0.10, 1.82, -0.225, 0.09, 0.07, 0.04, [0.55, 0.85, 1.0], 0, 0, 1);
        box(opaqueCubes, 0.10, 1.82, -0.225, 0.09, 0.07, 0.04, [0.65, 0.68, 0.72], 0, 0, 1);
      } else if (this.archetype === "hanami") {
        box(opaqueCubes, -0.24, 1.50, 0, 0.36, 0.16, 0.44, [0.72, 0.18, 0.20]);
        box(opaqueCubes, -0.11, 1.92, -0.34, 0.08, 0.08, 0.38, [0.16, 0.11, 0.10], 0.45);
        box(opaqueCubes, 0.11, 1.92, -0.34, 0.08, 0.08, 0.38, [0.16, 0.11, 0.10], 0.45);
      } else if (this.archetype === "toji") {
        box(opaqueCubes, 0, 2.03, 0, 0.47, 0.11, 0.47, [0.08, 0.08, 0.10]);
        box(opaqueCubes, 0, 1.22, 0, 0.74, 0.18, 0.46, [0.46, 0.24, 0.58], 0, 0.35);
        box(opaqueCubes, 0.48, 1.02, -0.38, 0.05, 0.08, 0.72, [0.82, 0.85, 0.90]);
        box(opaqueCubes, -0.10, 1.82, -0.225, 0.09, 0.07, 0.04, this.eyeCol, 0, 0, 1);
        box(opaqueCubes, 0.10, 1.82, -0.225, 0.09, 0.07, 0.04, this.eyeCol, 0, 0, 1);
      } else {
        const ec = this.domainStunned ? [0.65, 0.92, 1.0] : this.eyeCol;
        box(opaqueCubes, -0.10, 1.82, -0.225, 0.09, 0.07, 0.04, ec, 0, 0, 1);
        box(opaqueCubes, 0.10, 1.82, -0.225, 0.09, 0.07, 0.04, ec, 0, 0, 1);
        box(opaqueCubes, 0, 1.20, -0.195, 0.16, 0.16, 0.04, ec, 0, 0, 1);
      }

      if (this.isSpecial) {
        const ratio = Math.max(0, Math.min(1, this.hp / this.maxHp));
        const hy = this.y + (this.archetype === "mahoraga" ? 2.86 : 2.52) * s;
        pushInst(opaqueCubes, ox, hy, oz, 0.92, 0.08, 0.05, h, 0, 0, 0.08, 0.08, 0.12, 1, 1);
        const fw = 0.90 * ratio;
        if (fw > 0.01) {
          const shift = -(0.90 - fw) * 0.5;
          const [bx, by, bz] = localToWorld(ox, hy, oz, h, shift, 0, -0.01);
          pushInst(opaqueCubes, bx, by, bz, fw, 0.065, 0.06, h, 0, 0, this.auraCol[0], this.auraCol[1], this.auraCol[2], 1, 1);
        }
        const dr = 0.85 + 0.12 * Math.sin(timeSec * 6 + this.x);
        pushInst(additiveCubes, ox, this.y + 0.05, oz, dr * 2, 0.05, dr * 2, STATIC_YAW, 0, 0, this.auraCol[0], this.auraCol[1], this.auraCol[2], 0.26, 1);
      }
    }
  }

  // ---------- Visual VFX Primitives ----------
  class SparkParticle {
    constructor(x, y, z, vx, vy, vz, size, color, life, additive = true, elongate = 1.0, grav = 18.0) {
      this.x = x; this.y = y; this.z = z;
      this.vx = vx; this.vy = vy; this.vz = vz;
      this.size = size;
      this.elongate = elongate;
      this.color = color;
      this.life = life;
      this.maxLife = life;
      this.additive = additive;
      this.grav = grav;
      this.age = 0;
    }
    update(dt, world) {
      this.age += dt;
      if (this.age >= this.maxLife) return false;
      this.vy -= this.grav * dt;
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.z += this.vz * dt;
      const fl = world.getFloorHeight(this.x, this.z) + 0.06;
      if (this.y < fl) {
        this.y = fl;
        this.vy = Math.abs(this.vy) * 0.3;
        this.vx *= 0.7;
        this.vz *= 0.7;
      }
      return true;
    }
    append(opaqueCubes, additiveCubes) {
      const rem = Math.max(0, 1 - this.age / this.maxLife);
      const sc = this.size * (0.35 + 0.65 * rem);
      const [yaw, pitch] = dirToYawPitch(this.vx, this.vy, this.vz);
      const target = this.additive ? additiveCubes : opaqueCubes;
      pushInst(
        target,
        this.x, this.y, this.z,
        sc, sc, sc * this.elongate,
        yaw, pitch, 0,
        this.color[0], this.color[1], this.color[2],
        this.additive ? (this.color[3] ?? 0.9) * rem : 1.0,
        this.additive ? 1.0 : 0.0
      );
    }
  }

  class RingWave3D {
    constructor(cx, cy, cz, nx, ny, nz, r0, r1, thickness, color, duration, segments = 14) {
      this.cx = cx; this.cy = cy; this.cz = cz;
      this.nx = nx; this.ny = ny; this.nz = nz;
      this.r0 = r0; this.r1 = r1;
      this.thickness = thickness;
      this.color = color;
      this.duration = duration;
      this.segments = segments;
      this.age = 0;
    }
    update(dt) {
      this.age += dt;
      return this.age < this.duration;
    }
    append(additiveCubes) {
      const p = Math.min(1, this.age / this.duration);
      const ease = 1 - Math.pow(1 - p, 2.4);
      const fade = 1 - p;
      const r = this.r0 + (this.r1 - this.r0) * ease;
      const th = this.thickness * (0.35 + 0.65 * fade);
      append3DRing(
        additiveCubes,
        this.cx, this.cy, this.cz,
        this.nx, this.ny, this.nz,
        r, th,
        [this.color[0], this.color[1], this.color[2], 0.88 * fade],
        this.segments, 0, 1.0
      );
    }
  }

  class ShockwaveSphere {
    constructor(x, y, z, r0, r1, color, duration) {
      this.x = x; this.y = y; this.z = z;
      this.r0 = r0; this.r1 = r1;
      this.color = color;
      this.duration = duration;
      this.age = 0;
    }
    update(dt) {
      this.age += dt;
      return this.age < this.duration;
    }
    append(additiveSpheres) {
      const p = Math.min(1, this.age / this.duration);
      const ease = 1 - Math.pow(1 - p, 2.2);
      const r = (this.r0 + (this.r1 - this.r0) * ease) * 2;
      pushInst(
        additiveSpheres,
        this.x, this.y, this.z,
        r, r, r,
        STATIC_YAW, 0, 0,
        this.color[0], this.color[1], this.color[2],
        0.85 * (1 - p), 2.0
      );
    }
  }

  class LightningBolt3D {
    constructor(ax, ay, az, bx, by, bz, opts = {}) {
      this.thickness = opts.thickness ?? 0.11;
      this.duration = opts.duration ?? 0.16;
      this.core = opts.core ?? [0.95, 0.92, 1.0, 1.0];
      this.glow = opts.glow ?? [0.72, 0.22, 1.0, 0.85];
      this.coreOpaque = !!opts.coreOpaque;
      this.age = 0;
      const segs = opts.segments ?? 7;
      const jitter = opts.jitter ?? 0.55;
      const dx = bx - ax, dy = by - ay, dz = bz - az;
      const [u, v] = orthoBasis(dx, dy, dz);
      this.pts = [];
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const env = Math.sin(Math.PI * t) * jitter;
        const j1 = (i === 0 || i === segs) ? 0 : rand(-env, env);
        const j2 = (i === 0 || i === segs) ? 0 : rand(-env, env);
        this.pts.push([
          ax + dx * t + u[0] * j1 + v[0] * j2,
          ay + dy * t + u[1] * j1 + v[1] * j2,
          az + dz * t + u[2] * j1 + v[2] * j2,
        ]);
      }
    }
    update(dt) {
      this.age += dt;
      return this.age < this.duration;
    }
    append(opaqueCubes, additiveCubes) {
      const fade = Math.max(0, 1 - this.age / this.duration);
      const th = this.thickness * (0.4 + 0.6 * fade);
      for (let i = 0; i < this.pts.length - 1; i++) {
        const a = this.pts[i], b = this.pts[i + 1];
        if (this.coreOpaque) {
          append3DBeam(opaqueCubes, a[0], a[1], a[2], b[0], b[1], b[2], th, th, 0, [this.core[0], this.core[1], this.core[2], 1], 1.0);
        } else {
          append3DBeam(additiveCubes, a[0], a[1], a[2], b[0], b[1], b[2], th, th, 0, [this.core[0], this.core[1], this.core[2], fade], 1.0);
        }
        append3DBeam(
          additiveCubes,
          a[0], a[1], a[2], b[0], b[1], b[2],
          th * 2.5, th * 2.5, 0,
          [this.glow[0], this.glow[1], this.glow[2], (this.glow[3] ?? 0.88) * fade],
          1.0
        );
      }
    }
  }

  function spawnBlackFlashBolts(boltsOut, cx, cy, cz, count = 10, span = 8.5) {
    for (let i = 0; i < count; i++) {
      const ang = rand(0, TAU);
      const elev = rand(-0.25, 0.95);
      const r = rand(2.8, span);
      const ce = Math.cos(elev);
      boltsOut.push(
        new LightningBolt3D(
          cx, cy, cz,
          cx + Math.cos(ang) * ce * r,
          cy + Math.sin(elev) * r,
          cz + Math.sin(ang) * ce * r,
          {
            thickness: 0.14,
            jitter: 0.85,
            duration: 0.22,
            segments: 8,
            coreOpaque: true,
            core: [0.02, 0.01, 0.03, 1.0],
            glow: [1.0, 0.08, 0.22, 0.94],
          }
        )
      );
    }
  }

  // ---------- Technique Projectiles & Shikigami ----------
  class SlashBlade3D {
    constructor(x, y, z, dx, dy, dz, opts = {}) {
      this.x = x; this.y = y; this.z = z;
      const l = Math.max(1e-6, Math.hypot(dx, dy, dz));
      this.dx = dx / l; this.dy = dy / l; this.dz = dz / l;
      this.roll = opts.roll ?? 0;
      this.width = opts.width ?? 5.4;
      this.speed = opts.speed ?? 52;
      this.life = opts.life ?? 1.15;
      this.dmg = opts.dmg ?? 140;
      this.core = opts.core ?? [1.0, 0.92, 0.95];
      this.glow = opts.glow ?? [1.0, 0.14, 0.28];
      this.age = 0;
      this.hitSet = new Set();
    }
    update(dt, g) {
      this.age += dt;
      if (this.age >= this.life) return false;
      this.x += this.dx * this.speed * dt;
      this.y += this.dy * this.speed * dt;
      this.z += this.dz * this.speed * dt;
      if (Math.abs(this.x) > ARENA_HALF_SIZE + 4 || Math.abs(this.z) > ARENA_HALF_SIZE + 4) return false;

      const fl = g.world.getFloorHeight(this.x, this.z);
      if (this.y < fl + 2.2) {
        g.world.carveFloor(this.x, this.z, 2.2, 1.15, [0.22, 0.08, 0.10], true, 6.5);
      }
      g.world.damageHousesSphere(this.x, this.y, this.z, this.width * 0.48, this.dmg * 1.4, "erase", [this.dx, this.dy, this.dz], [...this.glow, 0.9]);

      for (const e of g.enemies) {
        if (!e.alive || this.hitSet.has(e)) continue;
        const d = Math.hypot(e.x - this.x, e.y + e.scale - this.y, e.z - this.z);
        if (d <= this.width * 0.58) {
          this.hitSet.add(e);
          e.takeDamage(this.dmg);
          e.applyImpulse(this.dx * 12, 4.5, this.dz * 12, 0.4);
          if (!e.alive) g.onEnemyDefeated(e, "red");
        }
      }
      return true;
    }
    append(additiveCubes, glowLights) {
      const [u, v] = orthoBasis(this.dx, this.dy, this.dz);
      const cr = Math.cos(this.roll), sr = Math.sin(this.roll);
      const sx = u[0] * cr + v[0] * sr;
      const sy = u[1] * cr + v[1] * sr;
      const sz = u[2] * cr + v[2] * sr;
      const fade = Math.max(0.2, 1 - (this.age / this.life) * 0.5);
      const segs = 6;
      const pts = [];
      for (let i = 0; i <= segs; i++) {
        const t = -1 + (2 * i) / segs;
        const arc = (1 - t * t) * this.width * 0.24;
        pts.push([
          this.x + sx * (t * this.width * 0.5) + this.dx * arc,
          this.y + sy * (t * this.width * 0.5) + this.dy * arc,
          this.z + sz * (t * this.width * 0.5) + this.dz * arc,
        ]);
      }
      for (let i = 0; i < segs; i++) {
        const a = pts[i], b = pts[i + 1];
        const th = Math.max(0.04, 0.13 * Math.sin(((i + 0.5) / segs) * Math.PI));
        append3DBeam(additiveCubes, a[0], a[1], a[2], b[0], b[1], b[2], th, 2.2 * th, this.roll, [...this.core, 0.95 * fade], 1.0);
        append3DBeam(additiveCubes, a[0], a[1], a[2], b[0], b[1], b[2], 2.8 * th, 5.2 * th, this.roll, [...this.glow, 0.58 * fade], 1.0);
      }
      glowLights.push([[this.x, this.y, this.z], this.glow, 32 * fade]);
    }
  }

  class BlueOrb {
    constructor(x, y, z, dx, dy, dz) {
      this.x = x; this.y = y; this.z = z;
      this.dx = dx; this.dy = dy; this.dz = dz;
      this.speed = 19.5;
      this.age = 0;
      this.life = 3.5;
      this.tickAcc = 0;
      this.consumed = false;
    }
    update(dt, g) {
      if (this.consumed) return false;
      this.age += dt;
      this.speed = Math.max(4.4, this.speed * (1 - 1.22 * dt));
      // Gentle telekinetic steering when Gojo aims while Blue is active!
      if (g.aimFwd) {
        const curDist = Math.max(6.0, Math.min(24.0, Math.hypot(this.x - g.camX, this.y - g.camY, this.z - g.camZ)));
        const tx = g.camX + g.aimFwd[0] * curDist;
        const ty = g.camY + g.aimFwd[1] * curDist;
        const tz = g.camZ + g.aimFwd[2] * curDist;
        this.x += (tx - this.x) * Math.min(1, 2.8 * dt);
        this.y += (ty - this.y) * Math.min(1, 2.8 * dt);
        this.z += (tz - this.z) * Math.min(1, 2.8 * dt);
      }
      this.x += this.dx * this.speed * dt;
      this.y += this.dy * this.speed * dt;
      this.z += this.dz * this.speed * dt;
      const fl = g.world.getFloorHeight(this.x, this.z);
      if (this.y < fl + 1.4) {
        this.y = fl + 1.4;
        if (this.dy < 0) this.dy = 0;
      }

      this.tickAcc += dt;
      if (this.tickAcc >= 0.06) {
        this.tickAcc = 0;
        if (this.y - fl <= 4.2) {
          if (g.world.carveFloor(this.x, this.z, 3.6, 1.35, [0.08, 0.24, 0.48], true, 7.5)) {
            g.sounds.play("structure_break", 0.45, 0.14);
          }
        }
        g.world.damageHousesSphere(this.x, this.y, this.z, 5.6, 20, "attract");
      }

      for (const e of g.enemies) {
        if (!e.alive) continue;
        const ex = this.x - e.x, ey = this.y - (e.y + e.scale), ez = this.z - e.z;
        const d = Math.hypot(ex, ey, ez);
        if (d < 14.5) {
          const inv = 1 / Math.max(0.1, d);
          const nx = ex * inv, ny = ey * inv, nz = ez * inv;
          const pull = (1 - d / 14.5) * 34 + 9;
          e.vx += (nx * pull - nz * 10 - e.vx * 2.5) * dt * 4.5;
          e.vy += (ny * pull + 6.5 - e.vy * 1.5) * dt * 4.0;
          e.vz += (nz * pull + nx * 10 - e.vz * 2.5) * dt * 4.5;
          e.ragdollTimer = Math.max(e.ragdollTimer, 0.25);
          if (d < 2.3) {
            e.takeDamage(220 * dt);
            if (!e.alive) g.onEnemyDefeated(e, "blue");
          }
        }
      }

      if (Math.random() < 0.45) {
        const a = rand(0, TAU), el = rand(-0.7, 0.7), r = 3.4;
        g.bolts.push(
          new LightningBolt3D(
            this.x + Math.cos(a) * Math.cos(el) * r,
            this.y + Math.sin(el) * r,
            this.z + Math.sin(a) * Math.cos(el) * r,
            this.x, this.y, this.z,
            { thickness: 0.09, duration: 0.12, glow: [0.18, 0.68, 1.0, 0.9] }
          )
        );
      }

      if (this.age >= this.life) {
        for (const e of g.enemies) {
          if (e.alive && Math.hypot(e.x - this.x, e.y + e.scale - this.y, e.z - this.z) < 2.3) {
            e.takeDamage(9999);
            g.onEnemyDefeated(e, "blue");
          }
        }
        g.spheres.push(new ShockwaveSphere(this.x, this.y, this.z, 3.2, 0.2, [0.2, 0.72, 1.0], 0.22));
        g.rings.push(new RingWave3D(this.x, this.y, this.z, 0, 1, 0, 4.2, 0.2, 0.16, [0.35, 0.85, 1.0], 0.22));
        return false;
      }
      return true;
    }
    append(opaqueSpheres, additiveSpheres, additiveCubes, glowLights) {
      const rb = 1.15 * (1 + 0.11 * Math.sin(28 * this.age));
      const c = rb * 0.48 * 2, s1 = rb * 1.15 * 2, s2 = rb * 1.85 * 2;
      pushInst(opaqueSpheres, this.x, this.y, this.z, c, c, c, STATIC_YAW, 0, 0, 0.85, 0.97, 1.0, 1, 1.0);
      pushInst(additiveSpheres, this.x, this.y, this.z, s1, s1, s1, STATIC_YAW, 0, 0, 0.12, 0.58, 1.0, 0.88, 2.0);
      pushInst(additiveSpheres, this.x, this.y, this.z, s2, s2, s2, STATIC_YAW, 0, 0, 0.08, 0.38, 1.0, 0.45, 2.0);
      append3DRing(additiveCubes, this.x, this.y, this.z, 0.25, 0.92, 0.2, rb * 1.95, 0.07, [0.35, 0.82, 1.0, 0.88], 14, 10 * this.age);
      append3DRing(additiveCubes, this.x, this.y, this.z, -0.3, 0.88, -0.25, rb * 1.5, 0.06, [0.7, 0.92, 1.0, 0.75], 12, -12 * this.age);
      glowLights.push([[this.x, this.y, this.z], [0.15, 0.62, 1.0], 62]);
    }
  }

  class RedProjectile {
    constructor(x, y, z, dx, dy, dz) {
      this.x = x; this.y = y; this.z = z;
      this.ox = x; this.oy = y; this.oz = z;
      this.dx = dx; this.dy = dy; this.dz = dz;
      this.speed = 48;
      this.life = 1.65;
      this.age = 0;
      this.ringAcc = 0;
    }
    update(dt, g) {
      this.age += dt;
      this.ringAcc += dt;
      if (this.ringAcc >= 0.055) {
        this.ringAcc = 0;
        g.rings.push(new RingWave3D(this.x, this.y, this.z, this.dx, this.dy, this.dz, 0.3, 1.8, 0.09, [1.0, 0.25, 0.38], 0.18, 12));
      }
      const sub = dt / 3;
      for (let s = 0; s < 3; s++) {
        this.x += this.dx * this.speed * sub;
        this.y += this.dy * this.speed * sub;
        this.z += this.dz * this.speed * sub;
        // Check Mid-Air Fusion with any active BlueOrb -> 200% UNRESTRICTED HOLLOW PURPLE!
        const hitBlue = g.blueOrbs && g.blueOrbs.find((b) => !b.consumed && Math.hypot(b.x - this.x, b.y - this.y, b.z - this.z) < 3.9);
        if (hitBlue) {
          hitBlue.consumed = true;
          this._fuseHollowPurpleNuke(g, (this.x + hitBlue.x) * 0.5, (this.y + hitBlue.y) * 0.5, (this.z + hitBlue.z) * 0.5);
          return false;
        }
        const fl = g.world.getFloorHeight(this.x, this.z);
        const hitEnemy = g.enemies.some((e) => e.alive && (e.x - this.x) ** 2 + (e.y + 1 - this.y) ** 2 + (e.z - this.z) ** 2 < 2.2);
        const outBounds = Math.abs(this.x) > ARENA_HALF_SIZE - 0.5 || Math.abs(this.z) > ARENA_HALF_SIZE - 0.5;
        if (this.y <= fl + 0.38 || g.pointHitsHouse(this.x, this.y, this.z, 0.4) || hitEnemy || outBounds || this.age >= this.life) {
          this._explode(g);
          return false;
        }
      }
      return true;
    }
    _fuseHollowPurpleNuke(g, fx, fy, fz) {
      g.sounds.play("purple_launch", 1.15);
      g.sounds.play("thunder", 1.0);
      g.sounds.play("structure_break", 1.0);
      g.addShake(1.0);
      g.showBanner("200% HOLLOW PURPLE!", "BLUE + RED MID-AIR UNRESTRICTED FUSION NUKE!", [215, 115, 255]);
      g.world.carveFloor(fx, fz, 15.5, 3.2, [0.34, 0.08, 0.52], true, 18);
      g.world.damageHousesSphere(fx, fy, fz, 16.5, 999, "erase", [this.dx, 0, this.dz], [0.82, 0.25, 1.0, 0.96]);
      g.damageEnemiesRadius(fx, fy, fz, 18.0, 999, 44, "purple");
      g.spheres.push(new ShockwaveSphere(fx, fy, fz, 1.5, 19.5, [0.76, 0.20, 1.0], 0.52));
      g.spheres.push(new ShockwaveSphere(fx, fy, fz, 0.8, 12.5, [0.32, 0.72, 1.0], 0.38));
      g.rings.push(new RingWave3D(fx, fy, fz, 0, 1, 0, 1.5, 22.0, 0.36, [0.88, 0.42, 1.0], 0.52, 22));
      g.rings.push(new RingWave3D(fx, fy, fz, 0.35, 0.85, 0.25, 1.2, 17.5, 0.26, [0.35, 0.78, 1.0], 0.44, 18));
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * TAU + rand(-0.15, 0.15);
        const cols = [[0.82, 0.25, 1.0, 0.96], [0.22, 0.72, 1.0, 0.95], [1.0, 0.22, 0.42, 0.95]];
        g.bolts.push(new LightningBolt3D(
          fx, fy, fz,
          fx + Math.cos(a) * rand(8, 16), fy + rand(-2, 10), fz + Math.sin(a) * rand(8, 16),
          { thickness: 0.2, duration: 0.32, glow: cols[k % 3] }
        ));
      }
      g.purples.push(new HollowPurpleProjectile(fx, Math.max(1.6, fy), fz, this.dx, this.dy, this.dz));
    }
    _explode(g) {
      g.sounds.play("red_blast", 0.95);
      g.sounds.play("structure_break", 0.75);
      const dist = Math.hypot(this.x - g.camX, this.y - g.camY, this.z - g.camZ);
      g.addShake(Math.max(0.25, 1.15 / (1 + dist * 0.09)));
      g.world.carveFloor(this.x, this.z, 8.8, 2.3, [0.38, 0.10, 0.14], true, 14);
      g.world.damageHousesSphere(this.x, this.y, this.z, 8.4, 140, "repel");
      g.spheres.push(new ShockwaveSphere(this.x, this.y, this.z, 0.8, 9.6, [1.0, 0.16, 0.28], 0.32));
      g.rings.push(new RingWave3D(this.x, this.y + 0.2, this.z, 0, 1, 0, 0.8, 11.5, 0.24, [1.0, 0.25, 0.38], 0.36, 16));
      g.rings.push(new RingWave3D(this.x, this.y + 0.2, this.z, 0.3, 0.9, 0.2, 0.5, 8.2, 0.16, [1.0, 0.65, 0.72], 0.28, 14));
      for (let k = 0; k < 4; k++) {
        const a = rand(0, TAU);
        g.bolts.push(
          new LightningBolt3D(
            this.x, this.y + 0.3, this.z,
            this.x + Math.cos(a) * 6.5, this.y + rand(0.5, 4.5), this.z + Math.sin(a) * 6.5,
            { glow: [1.0, 0.18, 0.32, 0.95], duration: 0.2 }
          )
        );
      }
      g.damageEnemiesRadius(this.x, this.y, this.z, 4.2, 300, 26, "red");
      g.damageEnemiesRadius(this.x, this.y, this.z, 13.5, 55, 28, "red");
    }
    append(opaqueSpheres, additiveSpheres, additiveCubes, glowLights) {
      const tx = this.x - this.dx * 3.2, ty = this.y - this.dy * 3.2, tz = this.z - this.dz * 3.2;
      append3DBeam(additiveCubes, tx, ty, tz, this.x, this.y, this.z, 0.22, 0.22, 0, [1.0, 0.2, 0.34, 0.85], 1.0);
      pushInst(opaqueSpheres, this.x, this.y, this.z, 0.6, 0.6, 0.6, STATIC_YAW, 0, 0, 1.0, 0.92, 0.94, 1, 1.0);
      pushInst(additiveSpheres, this.x, this.y, this.z, 1.56, 1.56, 1.56, STATIC_YAW, 0, 0, 1.0, 0.14, 0.28, 0.9, 2.0);
      glowLights.push([[this.x, this.y, this.z], [1.0, 0.18, 0.3], 44]);
    }
  }

  class HollowPurpleProjectile {
    constructor(x, y, z, dx, dy, dz) {
      this.x = x; this.y = Math.max(1.45, y); this.z = z;
      this.dx = dx; this.dy = dy; this.dz = dz;
      this.speed = 36;
      this.life = 3.4;
      this.age = 0;
      this.boomAcc = 0;
    }
    update(dt, g) {
      this.age += dt;
      if (this.age >= this.life) return false;
      this.x += this.dx * this.speed * dt;
      this.y += this.dy * this.speed * dt;
      this.z += this.dz * this.speed * dt;
      if (this.y < 1.45) {
        this.y = 1.45;
        if (this.dy < 0) {
          this.dy = 0;
          const hl = Math.max(1e-5, Math.hypot(this.dx, this.dz));
          this.dx /= hl; this.dz /= hl;
        }
      }
      if (Math.abs(this.x) > ARENA_HALF_SIZE + 6 || Math.abs(this.z) > ARENA_HALF_SIZE + 6) return false;

      if (this.y < 4.8) {
        g.world.carveFloor(this.x, this.z, 5.2, 2.7, [0.30, 0.08, 0.46], true, 11.5);
      }
      const brk = g.world.damageHousesSphere(this.x, this.y, this.z, 5.4, 999, "erase", [this.dx, 0, this.dz], [0.78, 0.22, 1.0, 0.94]);
      if (brk > 0) {
        g.addShake(0.18);
        g.sounds.play("structure_break", 0.7, 0.12);
      }
      g.damageEnemiesRadius(this.x, this.y, this.z, 5.0, 999, 30, "purple");

      this.boomAcc += dt;
      if (this.boomAcc >= 0.09) {
        this.boomAcc = 0;
        g.rings.push(new RingWave3D(this.x, this.y, this.z, this.dx, this.dy, this.dz, 1.2, 6.4, 0.16, [0.78, 0.32, 1.0], 0.24, 14));
      }
      if (Math.random() < 0.85) {
        const a = rand(0, TAU), el = rand(-0.7, 0.8), r = 4.8;
        const glows = [[0.75, 0.22, 1.0, 0.92], [0.22, 0.65, 1.0, 0.9], [1.0, 0.2, 0.38, 0.9]];
        g.bolts.push(
          new LightningBolt3D(
            this.x, this.y, this.z,
            this.x + Math.cos(a) * Math.cos(el) * r,
            this.y + Math.sin(el) * r,
            this.z + Math.sin(a) * Math.cos(el) * r,
            { glow: glows[Math.floor(Math.random() * 3)], duration: 0.14 }
          )
        );
      }
      return true;
    }
    append(opaqueSpheres, additiveSpheres, additiveCubes, glowLights) {
      const rm = 2.3 * (1 + 0.09 * Math.sin(36 * this.age));
      const c = rm * 0.5 * 2, s1 = rm * 2, s2 = rm * 1.55 * 2;
      pushInst(opaqueSpheres, this.x, this.y, this.z, c, c, c, STATIC_YAW, 0, 0, 0.98, 0.92, 1.0, 1, 1.0);
      pushInst(additiveSpheres, this.x, this.y, this.z, s1, s1, s1, STATIC_YAW, 0, 0, 0.72, 0.16, 1.0, 0.9, 2.0);
      pushInst(additiveSpheres, this.x, this.y, this.z, s2, s2, s2, STATIC_YAW, 0, 0, 0.48, 0.10, 0.98, 0.52, 2.0);
      append3DRing(additiveCubes, this.x, this.y, this.z, this.dx, this.dy, this.dz, rm * 1.38, 0.11, [0.92, 0.65, 1.0, 0.9], 16, this.age * 14);
      append3DRing(additiveCubes, this.x, this.y, this.z, -this.dz, 0.6, this.dx, rm * 1.25, 0.09, [0.38, 0.78, 1.0, 0.85], 14, -this.age * 11);
      glowLights.push([[this.x, this.y, this.z], [0.76, 0.24, 1.0], 115]);
    }
  }

  class FirePillar {
    constructor(x, y, z) {
      this.x = x; this.y = y; this.z = z;
      this.age = 0;
      this.life = 1.45;
    }
    update(dt) {
      this.age += dt;
      return this.age < this.life;
    }
    append(additiveCubes, glowLights) {
      const p = this.age / this.life;
      const fade = Math.max(0, 1 - p);
      const h = 18 * Math.min(1, 4.5 * p);
      const r = (2.8 + 1.8 * p) * (0.4 + 0.6 * fade);
      append3DBeam(additiveCubes, this.x, this.y, this.z, this.x, this.y + h, this.z, r, r, this.age * 6, [1.0, 0.88, 0.42, 0.88 * fade], 1.0);
      append3DBeam(additiveCubes, this.x, this.y, this.z, this.x, this.y + h * 1.05, this.z, r * 1.9, r * 1.9, -this.age * 4, [1.0, 0.35, 0.06, 0.56 * fade], 1.0);
      for (let k = 0; k < 5; k++) {
        const ry = this.y + ((k / 5 + this.age * 1.4) % 1) * h;
        append3DRing(additiveCubes, this.x, ry, this.z, 0, 1, 0, r * 1.35, 0.14, [1.0, 0.55, 0.12, 0.72 * fade], 14, this.age * 8 + k);
      }
      glowLights.push([[this.x, this.y + 4, this.z], [1.0, 0.45, 0.1], 185 * fade]);
    }
  }

  class FireArrowProjectile {
    constructor(x, y, z, dx, dy, dz) {
      this.x = x; this.y = y; this.z = z;
      this.dx = dx; this.dy = dy; this.dz = dz;
      this.speed = 54;
      this.life = 1.6;
      this.age = 0;
    }
    update(dt, g) {
      this.age += dt;
      this.x += this.dx * this.speed * dt;
      this.y += this.dy * this.speed * dt;
      this.z += this.dz * this.speed * dt;
      const fl = g.world.getFloorHeight(this.x, this.z);
      const hitEnemy = g.enemies.some((e) => e.alive && (e.x - this.x) ** 2 + (e.y + 1 - this.y) ** 2 + (e.z - this.z) ** 2 < 2.8);
      const out = Math.abs(this.x) > ARENA_HALF_SIZE - 0.5 || Math.abs(this.z) > ARENA_HALF_SIZE - 0.5;
      if (this.y <= fl + 0.4 || g.pointHitsHouse(this.x, this.y, this.z, 0.5) || hitEnemy || out || this.age >= this.life) {
        const ey = Math.max(fl, this.y);
        g.sounds.play("flame_boom", 1.0);
        g.sounds.play("structure_break", 0.9);
        g.addShake(0.92);
        g.world.carveFloor(this.x, this.z, 11.0, 2.8, [0.45, 0.16, 0.04], true, 16);
        g.world.damageHousesSphere(this.x, ey + 2, this.z, 11.2, 320, "repel");
        g.damageEnemiesRadius(this.x, ey + 1.5, this.z, 12.0, 380, 32, "flame");
        g.pillars.push(new FirePillar(this.x, fl, this.z));
        g.spheres.push(new ShockwaveSphere(this.x, ey + 0.5, this.z, 1.2, 13.5, [1.0, 0.42, 0.08], 0.38));
        g.rings.push(new RingWave3D(this.x, fl + 0.25, this.z, 0, 1, 0, 1.0, 15.0, 0.28, [1.0, 0.58, 0.14], 0.42, 18));
        g.rings.push(new RingWave3D(this.x, fl + 1.6, this.z, 0, 1, 0, 0.8, 10.5, 0.2, [1.0, 0.85, 0.35], 0.32, 16));
        return false;
      }
      return true;
    }
    append(additiveCubes, glowLights) {
      const bx = this.x - this.dx * 2.8, by = this.y - this.dy * 2.8, bz = this.z - this.dz * 2.8;
      append3DBeam(additiveCubes, bx, by, bz, this.x, this.y, this.z, 0.16, 0.16, this.age * 16, [1.0, 0.92, 0.55, 0.98], 1.0);
      append3DBeam(additiveCubes, bx, by, bz, this.x, this.y, this.z, 0.45, 0.45, -this.age * 12, [1.0, 0.38, 0.08, 0.72], 1.0);
      glowLights.push([[this.x, this.y, this.z], [1.0, 0.52, 0.12], 70]);
    }
  }

  class DelayedDivergentImpact {
    constructor(x, y, z) {
      this.x = x; this.y = y; this.z = z;
      this.timer = 0.28;
    }
    update(dt, g) {
      this.timer -= dt;
      if (this.timer <= 0) {
        g.sounds.play("black_flash", 0.75);
        g.addShake(0.38);
        g.rings.push(new RingWave3D(this.x, this.y, this.z, 0, 1, 0, 0.3, 6.2, 0.18, [0.15, 0.88, 1.0], 0.26, 14));
        g.spheres.push(new ShockwaveSphere(this.x, this.y, this.z, 0.4, 5.2, [0.12, 0.85, 1.0], 0.24));
        g.world.carveFloor(this.x, this.z, 4.5, 1.4, [0.06, 0.28, 0.36], true, 10);
        g.world.damageHousesSphere(this.x, this.y, this.z, 4.8, 120, "repel");
        g.damageEnemiesRadius(this.x, this.y, this.z, 5.5, 150, 22, "teal");
        return false;
      }
      return true;
    }
    append(additiveSpheres) {
      const s = 1.1 * (0.8 + 0.3 * Math.sin(this.timer * 45));
      pushInst(additiveSpheres, this.x, this.y, this.z, s, s, s, STATIC_YAW, 0, 0, 0.15, 0.88, 1.0, 0.75, 2.0);
    }
  }

  class NueShikigami {
    constructor(x, y, z, h) {
      this.x = x; this.y = y; this.z = z;
      this.h = h;
      this.dx = Math.cos(h); this.dz = Math.sin(h);
      this.speed = 25;
      this.life = 1.85;
      this.age = 0;
      this.strikeTimer = 0.05;
    }
    update(dt, g) {
      this.age += dt;
      if (this.age >= this.life) return false;
      this.x += this.dx * this.speed * dt;
      this.z += this.dz * this.speed * dt;
      this.strikeTimer -= dt;
      if (this.strikeTimer <= 0) {
        this.strikeTimer = 0.16;
        const gy = g.world.getFloorHeight(this.x, this.z);
        g.bolts.push(
          new LightningBolt3D(this.x, this.y, this.z, this.x, gy + 0.1, this.z, {
            thickness: 0.15,
            duration: 0.2,
            core: [0.98, 0.9, 1.0, 1.0],
            glow: [0.75, 0.25, 1.0, 0.95],
          })
        );
        g.rings.push(new RingWave3D(this.x, gy + 0.2, this.z, 0, 1, 0, 0.4, 5.0, 0.15, [0.78, 0.35, 1.0], 0.24));
        g.world.carveFloor(this.x, this.z, 3.8, 1.2, [0.22, 0.12, 0.34], true, 8);
        g.world.damageHousesSphere(this.x, gy + 1.5, this.z, 4.8, 110, "repel");
        g.damageEnemiesRadius(this.x, gy + 1.0, this.z, 5.2, 145, 16, "shadow");
        g.sounds.play("thunder", 0.72, 0.1);
      }
      return true;
    }
    append(opaqueCubes, additiveCubes, glowLights) {
      const box = (buf, lx, ly, lz, sx, sy, sz, col, roll = 0, em = 0, alpha = 1) => {
        const [wx, wy, wz] = localToWorld(this.x, this.y, this.z, this.h, lx, ly, lz);
        pushInst(buf, wx, wy, wz, sx, sy, sz, this.h, 0, roll, col[0], col[1], col[2], alpha, em);
      };
      const flap = Math.sin(20 * this.age) * 0.52;
      box(opaqueCubes, 0, 0, 0, 1.05, 0.72, 1.85, [0.58, 0.28, 0.16]);
      box(opaqueCubes, 0, 0.15, -1.05, 0.68, 0.62, 0.65, [0.90, 0.88, 0.84]);
      box(opaqueCubes, -0.18, 0.20, -1.39, 0.13, 0.09, 0.05, [0.82, 0.28, 1.0], 0, 1);
      box(opaqueCubes, 0.18, 0.20, -1.39, 0.13, 0.09, 0.05, [0.82, 0.28, 1.0], 0, 1);
      box(opaqueCubes, -1.75, Math.sin(flap) * 0.65, -0.1, 2.7, 0.16, 1.25, [0.48, 0.22, 0.28], -flap);
      box(opaqueCubes, 1.75, Math.sin(flap) * 0.65, -0.1, 2.7, 0.16, 1.25, [0.48, 0.22, 0.28], flap);
      box(additiveCubes, -1.75, Math.sin(flap) * 0.65, -0.1, 2.85, 0.24, 1.35, [0.72, 0.25, 1.0], -flap, 1, 0.42);
      box(additiveCubes, 1.75, Math.sin(flap) * 0.65, -0.1, 2.85, 0.24, 1.35, [0.72, 0.25, 1.0], flap, 1, 0.42);
      glowLights.push([[this.x, this.y - 1, this.z], [0.72, 0.28, 1.0], 55]);
    }
  }

  class DivineDogShikigami {
    constructor(x, z, h, floorY) {
      this.x = x; this.y = floorY; this.z = z;
      this.h = h;
      this.dx = Math.cos(h); this.dz = Math.sin(h);
      this.speed = 30;
      this.life = 1.35;
      this.age = 0;
      this.hitSet = new Set();
    }
    update(dt, g) {
      this.age += dt;
      if (this.age >= this.life) return false;
      // Homing scent-lock onto nearest alive enemy ahead!
      let bestE = null, bestD = 18.5;
      for (const e of g.enemies) {
        if (!e.alive || this.hitSet.has(e)) continue;
        const ex = e.x - this.x, ez = e.z - this.z;
        const d = Math.hypot(ex, ez);
        if (d < bestD && (ex * this.dx + ez * this.dz) > -2.0) {
          bestD = d;
          bestE = e;
        }
      }
      if (bestE) {
        const wantH = Math.atan2(bestE.z - this.z, bestE.x - this.x);
        const diff = ((wantH - this.h + Math.PI * 3) % TAU) - Math.PI;
        this.h += diff * Math.min(1, 7.5 * dt);
        this.dx = Math.cos(this.h);
        this.dz = Math.sin(this.h);
      }
      this.x += this.dx * this.speed * dt;
      this.z += this.dz * this.speed * dt;
      if (Math.abs(this.x) > ARENA_HALF_SIZE || Math.abs(this.z) > ARENA_HALF_SIZE) return false;
      this.y = g.world.getFloorHeight(this.x, this.z);
      g.world.damageHousesSphere(this.x, this.y + 1.2, this.z, 2.8, 160, "repel");

      for (const e of g.enemies) {
        if (!e.alive || this.hitSet.has(e)) continue;
        if (Math.hypot(e.x - this.x, e.z - this.z) <= 3.2) {
          this.hitSet.add(e);
          e.takeDamage(225);
          e.applyImpulse(this.dx * 22, 9.5, this.dz * 22, 0.85);
          g.sounds.play("slash", 0.85);
          g.slashes.push(new SlashBlade3D(e.x, e.y + 1.1, e.z, this.dx, 0.1, this.dz, { roll: 0.55, width: 4.2, speed: 12, life: 0.2, glow: [0.65, 0.2, 1.0] }));
          g.slashes.push(new SlashBlade3D(e.x, e.y + 1.1, e.z, this.dx, 0.1, this.dz, { roll: -0.55, width: 4.2, speed: 12, life: 0.2, glow: [0.65, 0.2, 1.0] }));
          if (!e.alive) g.onEnemyDefeated(e, "shadow");
        }
      }
      return true;
    }
    append(opaqueCubes, additiveCubes) {
      const leap = Math.abs(Math.sin(12 * this.age)) * 0.45;
      const oy = this.y + leap;
      const box = (buf, lx, ly, lz, sx, sy, sz, col, em = 0, alpha = 1) => {
        const [wx, wy, wz] = localToWorld(this.x, oy, this.z, this.h, lx, ly, lz);
        pushInst(buf, wx, wy, wz, sx, sy, sz, this.h, 0, 0, col[0], col[1], col[2], alpha, em);
      };
      const blk = [0.06, 0.06, 0.09];
      const st = Math.sin(18 * this.age) * 0.45;
      box(opaqueCubes, 0, 1.05, 0, 0.92, 0.88, 2.15, blk);
      box(opaqueCubes, 0, 1.45, -1.18, 0.72, 0.68, 0.74, blk);
      box(opaqueCubes, 0, 1.32, -1.68, 0.42, 0.36, 0.55, blk);
      box(opaqueCubes, 0, 1.72, -1.52, 0.18, 0.18, 0.06, [0.95, 0.95, 1.0], 1);
      box(opaqueCubes, -0.24, 1.88, -1.12, 0.16, 0.36, 0.18, blk);
      box(opaqueCubes, 0.24, 1.88, -1.12, 0.16, 0.36, 0.18, blk);
      box(opaqueCubes, -0.2, 1.52, -1.56, 0.1, 0.08, 0.05, [1.0, 0.2, 0.32], 1);
      box(opaqueCubes, 0.2, 1.52, -1.56, 0.1, 0.08, 0.05, [1.0, 0.2, 0.32], 1);
      box(opaqueCubes, -0.34, 0.48, -0.75 + st, 0.22, 0.88, 0.24, blk);
      box(opaqueCubes, 0.34, 0.48, -0.75 - st, 0.22, 0.88, 0.24, blk);
      box(opaqueCubes, -0.34, 0.48, 0.75 - st, 0.22, 0.88, 0.24, blk);
      box(opaqueCubes, 0.34, 0.48, 0.75 + st, 0.22, 0.88, 0.24, blk);
      box(additiveCubes, 0, 1.1, 0, 1.25, 1.15, 2.5, [0.55, 0.22, 0.95], 1, 0.34);
    }
  }

  class MaxElephantShikigami {
    constructor(x, z, floorY, h) {
      this.x = x; this.z = z;
      this.floorY = floorY;
      this.y = floorY + 18.0;
      this.vy = -6.0;
      this.h = h;
      this.impacted = false;
      this.linger = 0.75;
    }
    update(dt, g) {
      if (!this.impacted) {
        this.vy -= 42.0 * dt;
        this.y += this.vy * dt;
        g.world.damageHousesSphere(this.x, this.y + 2, this.z, 4.5, 240, "repel");
        const fl = g.world.getFloorHeight(this.x, this.z);
        if (this.y <= fl) {
          this.y = fl;
          this.impacted = true;
          g.addShake(0.88);
          g.sounds.play("red_blast", 0.95);
          g.sounds.play("structure_break", 0.9);
          g.world.carveFloor(this.x, this.z, 9.6, 2.5, [0.08, 0.26, 0.42], true, 15);
          this.y = g.world.getFloorHeight(this.x, this.z);
          g.world.damageHousesSphere(this.x, this.y + 1.5, this.z, 9.2, 280, "repel");
          g.rings.push(new RingWave3D(this.x, this.y + 0.3, this.z, 0, 1, 0, 1.2, 17.5, 0.32, [0.28, 0.84, 1.0], 0.44, 20));
          g.rings.push(new RingWave3D(this.x, this.y + 0.9, this.z, 0, 1, 0, 0.9, 13.5, 0.22, [0.58, 0.94, 1.0], 0.36, 18));
          g.spheres.push(new ShockwaveSphere(this.x, this.y + 1.0, this.z, 1.0, 11.5, [0.25, 0.78, 1.0], 0.36));
          for (let k = 0; k < 22; k++) {
            const a = (k / 22) * TAU;
            g.sparks.push(new SparkParticle(
              this.x + Math.cos(a) * 2.2, this.y + 0.9, this.z + Math.sin(a) * 2.2,
              Math.cos(a) * rand(12, 22), rand(4, 9), Math.sin(a) * rand(12, 22),
              0.22, [0.35, 0.85, 1.0, 0.92], 0.55, true, 2.4
            ));
          }
          g.damageEnemiesRadius(this.x, this.y + 1.0, this.z, 14.5, 340, 36, "blue");
        }
        return true;
      }
      this.linger -= dt;
      return this.linger > 0;
    }
    append(opaqueCubes) {
      const box = (lx, ly, lz, sx, sy, sz, col, pitch = 0) => {
        const [wx, wy, wz] = localToWorld(this.x, this.y, this.z, this.h, lx, ly, lz);
        pushInst(opaqueCubes, wx, wy, wz, sx, sy, sz, this.h, pitch, 0, col[0], col[1], col[2], 1, 0);
      };
      const pg = [0.72, 0.56, 0.62];
      box(0, 2.3, 0, 2.9, 2.5, 4.2, pg);
      box(0, 2.7, -2.3, 1.9, 1.85, 1.7, pg);
      box(0, 3.72, -2.3, 1.5, 0.25, 1.3, [0.22, 0.20, 0.26]);
      box(-1.35, 2.65, -2.0, 0.25, 1.65, 1.25, pg);
      box(1.35, 2.65, -2.0, 0.25, 1.65, 1.25, pg);
      box(0, 1.45, -3.25, 0.58, 2.1, 0.58, pg, 0.22);
      box(-0.62, 1.95, -3.25, 0.18, 0.18, 1.15, [0.96, 0.95, 0.90], 0.25);
      box(0.62, 1.95, -3.25, 0.18, 0.18, 1.15, [0.96, 0.95, 0.90], 0.25);
      for (const sx of [-0.95, 0.95]) {
        for (const sz of [-1.35, 1.35]) {
          box(sx, 0.75, sz, 0.82, 1.5, 0.82, pg);
        }
      }
    }
  }

  class RikaShikigami {
    constructor(x, z, floorY, h) {
      this.x = x; this.z = z;
      this.floorY = floorY;
      this.y = floorY + 9.5;
      this.vy = -12.0;
      this.h = h;
      this.impacted = false;
      this.linger = 1.05;
      this.age = 0;
    }
    update(dt, g) {
      this.age += dt;
      if (!this.impacted) {
        this.vy -= 48.0 * dt;
        this.y += this.vy * dt;
        const fl = g.world.getFloorHeight(this.x, this.z);
        if (this.y <= fl) {
          this.y = fl;
          this.impacted = true;
          g.addShake(0.86);
          g.sounds.play("black_flash", 0.95);
          g.sounds.play("structure_break", 0.9);
          g.world.carveFloor(this.x, this.z, 8.8, 2.4, [0.34, 0.08, 0.24], true, 15);
          this.y = g.world.getFloorHeight(this.x, this.z);
          g.world.damageHousesSphere(this.x, this.y + 1.8, this.z, 8.8, 290, "repel");
          g.rings.push(new RingWave3D(this.x, this.y + 0.3, this.z, 0, 1, 0, 1.0, 13.5, 0.26, [1.0, 0.28, 0.75], 0.36, 18));
          g.spheres.push(new ShockwaveSphere(this.x, this.y + 1.2, this.z, 0.9, 9.8, [1.0, 0.22, 0.68], 0.32));
          spawnBlackFlashBolts(g.bolts, this.x, this.y + 1.6, this.z, 8, 8.0);
          g.damageEnemiesRadius(this.x, this.y + 1.0, this.z, 10.5, 340, 30, "purple");
        }
        return true;
      }
      this.linger -= dt;
      return this.linger > 0;
    }
    append(opaqueCubes, additiveCubes, glowLights) {
      const fade = this.impacted ? Math.max(0.15, this.linger / 1.05) : 1.0;
      const box = (buf, lx, ly, lz, sx, sy, sz, col, pitch = 0, roll = 0, em = 0, a = 1) => {
        const [wx, wy, wz] = localToWorld(this.x, this.y, this.z, this.h, lx, ly, lz);
        pushInst(buf, wx, wy, wz, sx, sy, sz, this.h, pitch, roll, col[0], col[1], col[2], a, em);
      };
      const dark = [0.06, 0.05, 0.09];
      const pale = [0.92, 0.90, 0.96];
      const smash = this.impacted ? 0.55 : -0.45;
      // Queen of Curses Rika Towering Manifestation
      box(opaqueCubes, 0, 2.5, 0, 2.3, 3.2, 1.5, dark);
      box(opaqueCubes, 0, 4.35, -0.25, 1.45, 1.35, 1.35, pale);
      box(opaqueCubes, 0, 4.42, -0.94, 0.52, 0.32, 0.08, [1.0, 0.18, 0.62], 0, 0, 1);
      box(opaqueCubes, 0, 3.92, -0.95, 0.88, 0.24, 0.08, [0.05, 0.02, 0.06]);
      // Giant Clawed Arms
      box(opaqueCubes, -1.75, 2.9, -0.85, 0.72, 2.4, 0.72, pale, smash, -0.25);
      box(opaqueCubes, 1.75, 2.9, -0.85, 0.72, 2.4, 0.72, pale, smash, 0.25);
      box(additiveCubes, 0, 2.8, 0, 3.1, 4.2, 2.2, [1.0, 0.22, 0.68], 0, 0, 1, 0.34 * fade);
      glowLights.push([[this.x, this.y + 3.2, this.z], [1.0, 0.25, 0.72], 85 * fade]);
    }
  }

  class EMWaveProjectile {
    constructor(x, y, z, dx, dy, dz) {
      this.x = x; this.y = y; this.z = z;
      this.dx = dx; this.dy = dy; this.dz = dz;
      this.speed = 56;
      this.life = 1.6;
      this.age = 0;
      this.arcAcc = 0;
    }
    update(dt, g) {
      this.age += dt;
      this.x += this.dx * this.speed * dt;
      this.y += this.dy * this.speed * dt;
      this.z += this.dz * this.speed * dt;
      this.arcAcc += dt;
      if (this.arcAcc >= 0.05) {
        this.arcAcc = 0;
        const a = rand(0, TAU);
        g.bolts.push(new LightningBolt3D(
          this.x, this.y, this.z,
          this.x + Math.cos(a) * 2.8, this.y + rand(-1.8, 1.8), this.z + Math.sin(a) * 2.8,
          { duration: 0.11, glow: [0.22, 0.92, 1.0, 0.95] }
        ));
      }
      const fl = g.world.getFloorHeight(this.x, this.z);
      const hitEnemy = g.enemies.some((e) => e.alive && (e.x - this.x) ** 2 + (e.y + 1 - this.y) ** 2 + (e.z - this.z) ** 2 < 2.8);
      const out = Math.abs(this.x) > ARENA_HALF_SIZE - 0.5 || Math.abs(this.z) > ARENA_HALF_SIZE - 0.5;
      if (this.y <= fl + 0.4 || g.pointHitsHouse(this.x, this.y, this.z, 0.45) || hitEnemy || out || this.age >= this.life) {
        const ey = Math.max(fl, this.y);
        g.sounds.play("thunder", 1.0);
        g.sounds.play("structure_break", 0.85);
        g.addShake(0.85);
        g.world.carveFloor(this.x, this.z, 9.8, 2.5, [0.08, 0.28, 0.38], true, 15);
        g.world.damageHousesSphere(this.x, ey + 1.5, this.z, 10.2, 310, "erase", [this.dx, this.dy, this.dz], [0.25, 0.95, 1.0, 0.95]);
        g.damageEnemiesRadius(this.x, ey + 1.0, this.z, 11.5, 360, 30, "teal");
        g.spheres.push(new ShockwaveSphere(this.x, ey + 0.5, this.z, 1.0, 12.0, [0.22, 0.92, 1.0], 0.34));
        g.rings.push(new RingWave3D(this.x, fl + 0.3, this.z, 0, 1, 0, 0.9, 13.5, 0.25, [0.35, 0.95, 1.0], 0.36, 16));
        for (let k = 0; k < 7; k++) {
          const a = (k / 7) * TAU + rand(-0.2, 0.2);
          g.bolts.push(new LightningBolt3D(
            this.x, ey + 0.4, this.z,
            this.x + Math.cos(a) * 8.5, ey + rand(1, 7), this.z + Math.sin(a) * 8.5,
            { thickness: 0.16, duration: 0.24, glow: [0.25, 0.92, 1.0, 0.96] }
          ));
        }
        return false;
      }
      return true;
    }
    append(opaqueSpheres, additiveSpheres, additiveCubes, glowLights) {
      pushInst(opaqueSpheres, this.x, this.y, this.z, 0.85, 0.85, 0.85, STATIC_YAW, 0, 0, 0.92, 0.99, 1.0, 1, 1.0);
      pushInst(additiveSpheres, this.x, this.y, this.z, 2.2, 2.2, 2.2, STATIC_YAW, 0, 0, 0.18, 0.90, 1.0, 0.9, 2.0);
      append3DRing(additiveCubes, this.x, this.y, this.z, this.dx, this.dy, this.dz, 1.35, 0.09, [0.55, 0.96, 1.0, 0.9], 12, this.age * 18);
      glowLights.push([[this.x, this.y, this.z], [0.22, 0.92, 1.0], 78]);
    }
  }

  class SupernovaOrb {
    constructor(x, y, z, vx, vy, vz, delay = 0.52) {
      this.x = x; this.y = y; this.z = z;
      this.vx = vx; this.vy = vy; this.vz = vz;
      this.timer = delay;
      this.age = 0;
    }
    update(dt, g) {
      this.age += dt;
      this.timer -= dt;
      this.vx *= Math.pow(0.08, dt);
      this.vy *= Math.pow(0.08, dt);
      this.vz *= Math.pow(0.08, dt);
      this.x += this.vx * dt;
      this.y = Math.max(g.world.getFloorHeight(this.x, this.z) + 0.8, this.y + this.vy * dt);
      this.z += this.vz * dt;
      if (this.timer <= 0) {
        g.sounds.play("red_blast", 0.72, 0.05);
        g.addShake(0.32);
        g.spheres.push(new ShockwaveSphere(this.x, this.y, this.z, 0.4, 5.8, [0.95, 0.08, 0.22], 0.24));
        g.rings.push(new RingWave3D(this.x, this.y, this.z, 0, 1, 0, 0.3, 6.4, 0.16, [1.0, 0.16, 0.28], 0.26));
        g.world.carveFloor(this.x, this.z, 4.2, 1.3, [0.32, 0.04, 0.08], true, 9);
        g.world.damageHousesSphere(this.x, this.y, this.z, 5.2, 165, "repel");
        g.damageEnemiesRadius(this.x, this.y, this.z, 6.0, 195, 22, "red");
        return false;
      }
      return true;
    }
    append(opaqueSpheres, additiveSpheres, additiveCubes, glowLights) {
      const pulse = 0.52 + 0.15 * Math.sin(this.age * 36);
      pushInst(opaqueSpheres, this.x, this.y, this.z, pulse, pulse, pulse, STATIC_YAW, 0, 0, 0.95, 0.12, 0.22, 1, 1.0);
      pushInst(additiveSpheres, this.x, this.y, this.z, pulse * 2.4, pulse * 2.4, pulse * 2.4, STATIC_YAW, 0, 0, 1.0, 0.08, 0.20, 0.85, 2.0);
      append3DRing(additiveCubes, this.x, this.y, this.z, 0, 1, 0, pulse * 1.6, 0.06, [1.0, 0.25, 0.38, 0.85], 10, this.age * 16);
      glowLights.push([[this.x, this.y, this.z], [1.0, 0.12, 0.24], 36]);
    }
  }

  class MaximumMeteor {
    constructor(tx, tz, floorY) {
      this.tx = tx; this.tz = tz;
      this.x = tx + rand(-8, 8);
      this.z = tz + rand(-8, 8);
      this.y = floorY + 38.0;
      const dist = Math.hypot(this.tx - this.x, floorY - this.y, this.tz - this.z);
      const spd = 34.0;
      this.vx = ((this.tx - this.x) / dist) * spd;
      this.vy = ((floorY - this.y) / dist) * spd;
      this.vz = ((this.tz - this.z) / dist) * spd;
      this.age = 0;
    }
    update(dt, g) {
      this.age += dt;
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.z += this.vz * dt;
      g.world.damageHousesSphere(this.x, this.y, this.z, 6.2, 420, "repel");
      const fl = g.world.getFloorHeight(this.x, this.z);
      if (this.y <= fl + 2.2) {
        g.sounds.play("flame_boom", 1.15);
        g.sounds.play("structure_break", 1.0);
        g.addShake(1.0);
        g.world.carveFloor(this.x, this.z, 14.5, 3.1, [0.48, 0.16, 0.04], true, 18);
        g.world.damageHousesSphere(this.x, fl + 2.5, this.z, 15.0, 650, "repel");
        g.damageEnemiesRadius(this.x, fl + 2.0, this.z, 16.5, 620, 42, "flame");
        g.pillars.push(new FirePillar(this.x, fl, this.z));
        g.spheres.push(new ShockwaveSphere(this.x, fl + 1.0, this.z, 2.5, 19.0, [1.0, 0.38, 0.06], 0.5));
        g.rings.push(new RingWave3D(this.x, fl + 0.4, this.z, 0, 1, 0, 2.0, 21.0, 0.36, [1.0, 0.55, 0.12], 0.52, 20));
        return false;
      }
      return true;
    }
    append(opaqueSpheres, additiveSpheres, additiveCubes, glowLights) {
      pushInst(opaqueSpheres, this.x, this.y, this.z, 7.6, 7.6, 7.6, this.age * 3, this.age * 2, 0, 0.24, 0.12, 0.08, 1, 0.4);
      pushInst(additiveSpheres, this.x, this.y, this.z, 9.8, 9.8, 9.8, STATIC_YAW, 0, 0, 1.0, 0.38, 0.06, 0.88, 2.0);
      append3DRing(additiveCubes, this.x, this.y, this.z, 0.2, 0.9, 0.1, 6.4, 0.22, [1.0, 0.65, 0.15, 0.9], 16, this.age * 10);
      glowLights.push([[this.x, this.y, this.z], [1.0, 0.45, 0.08], 220]);
    }
  }

  // ---------- New v11 3D Technique Constructs ----------
  class CursedNailProjectile {
    constructor(x, y, z, dx, dy, dz, hairpinDelay = 0.34) {
      this.x = x; this.y = y; this.z = z;
      const l = Math.max(1e-6, Math.hypot(dx, dy, dz));
      this.dx = dx / l; this.dy = dy / l; this.dz = dz / l;
      this.speed = 58;
      this.embedded = false;
      this.fuse = hairpinDelay;
      this.age = 0;
      this.targetEnemy = null;
    }
    update(dt, g) {
      this.age += dt;
      if (!this.embedded) {
        this.x += this.dx * this.speed * dt;
        this.y += this.dy * this.speed * dt;
        this.z += this.dz * this.speed * dt;
        const fl = g.world.getFloorHeight(this.x, this.z);
        for (const e of g.enemies) {
          if (e.alive && Math.hypot(e.x - this.x, e.y + 1.0 * e.scale - this.y, e.z - this.z) < 1.55) {
            this.embedded = true;
            this.targetEnemy = e;
            e.takeDamage(55);
            break;
          }
        }
        if (!this.embedded && (this.y <= fl + 0.15 || g.pointHitsHouse(this.x, this.y, this.z, 0.25) || this.age > 0.9 || Math.abs(this.x) > ARENA_HALF_SIZE - 0.5 || Math.abs(this.z) > ARENA_HALF_SIZE - 0.5)) {
          this.y = Math.max(fl + 0.15, this.y);
          this.embedded = true;
          g.sounds.play("slash", 0.55, 0.18);
        }
        return true;
      }
      if (this.targetEnemy && this.targetEnemy.alive) {
        this.x = this.targetEnemy.x;
        this.y = this.targetEnemy.y + 1.1 * this.targetEnemy.scale;
        this.z = this.targetEnemy.z;
      }
      this.fuse -= dt;
      if (this.fuse <= 0) {
        // Hairpin Detonation!
        g.sounds.play("black_flash", 0.72, 0.08);
        g.addShake(0.28);
        const fl = g.world.getFloorHeight(this.x, this.z);
        g.rings.push(new RingWave3D(this.x, this.y, this.z, 0, 1, 0, 0.3, 5.6, 0.16, [1.0, 0.30, 0.62], 0.26));
        g.spheres.push(new ShockwaveSphere(this.x, this.y, this.z, 0.4, 4.6, [0.35, 0.75, 1.0], 0.22));
        g.bolts.push(new LightningBolt3D(this.x, fl, this.z, this.x + rand(-1.5, 1.5), this.y + 5.5, this.z + rand(-1.5, 1.5), { thickness: 0.14, duration: 0.2, glow: [1.0, 0.28, 0.58, 0.95] }));
        if (this.y - fl < 3.8) g.world.carveFloor(this.x, this.z, 3.6, 1.1, [0.28, 0.08, 0.18], true, 8);
        g.world.damageHousesSphere(this.x, this.y, this.z, 4.5, 155, "repel");
        g.damageEnemiesRadius(this.x, this.y, this.z, 5.2, 165, 20, "purple");
        return false;
      }
      return true;
    }
    append(opaqueCubes, opaqueSpheres, additiveCubes, additiveSpheres, glowLights) {
      const bx = this.x - this.dx * 0.65, by = this.y - this.dy * 0.65, bz = this.z - this.dz * 0.65;
      append3DBeam(opaqueCubes, bx, by, bz, this.x, this.y, this.z, 0.07, 0.07, 0, [0.88, 0.90, 0.96, 1], 0.9);
      const pulse = this.embedded ? 0.16 + 0.09 * Math.sin(this.age * 48) : 0.13;
      append3DBeam(additiveCubes, bx, by, bz, this.x, this.y, this.z, pulse, pulse, this.age * 12, [1.0, 0.28, 0.58, 0.88], 1);
      if (this.embedded) {
        append3DRing(additiveCubes, this.x, this.y, this.z, 0, 1, 0, 0.55 + (0.34 - this.fuse) * 2.2, 0.05, [0.38, 0.82, 1.0, 0.85], 10, this.age * 14);
      }
      glowLights.push([[this.x, this.y, this.z], [1.0, 0.30, 0.62], 26]);
    }
  }

  class IceGlacier3D {
    constructor(x, z, floorY, scale = 1.0, life = 2.1) {
      this.x = x; this.z = z;
      this.y = floorY;
      this.scale = scale;
      this.life = life;
      this.age = 0;
      this.spires = [];
      for (let i = 0; i < 5; i++) {
        const ang = (i / 5) * TAU + rand(-0.3, 0.3);
        const dist = i === 0 ? 0 : rand(0.55, 1.35) * scale;
        this.spires.push({
          ox: Math.cos(ang) * dist,
          oz: Math.sin(ang) * dist,
          h: (i === 0 ? rand(3.6, 4.6) : rand(2.1, 3.3)) * scale,
          w: (i === 0 ? 0.82 : 0.56) * scale,
          yaw: ang,
          pitch: i === 0 ? rand(-0.08, 0.08) : 0.26,
        });
      }
    }
    update(dt, g) {
      this.age += dt;
      // Freeze & slow enemies caught in the glacier!
      for (const e of g.enemies) {
        if (!e.alive) continue;
        if (Math.hypot(e.x - this.x, e.z - this.z) <= 2.9 * this.scale) {
          e.vx *= 0.6;
          e.vz *= 0.6;
          e.ragdollTimer = Math.max(e.ragdollTimer, 0.15);
          e.takeDamage(32 * dt);
          if (!e.alive) g.onEnemyDefeated(e, "teal");
        }
      }
      if (this.age >= this.life) {
        g.sounds.play("structure_break", 0.65, 0.16);
        g.rings.push(new RingWave3D(this.x, this.y + 0.5, this.z, 0, 1, 0, 0.4, 4.8 * this.scale, 0.15, [0.48, 0.94, 1.0], 0.24));
        g.damageEnemiesRadius(this.x, this.y + 1.2, this.z, 4.2 * this.scale, 125, 16, "teal");
        return false;
      }
      return true;
    }
    append(opaqueCubes, opaqueSpheres, additiveCubes, additiveSpheres, glowLights) {
      const grow = Math.min(1, this.age / 0.14);
      const fade = this.age > this.life - 0.25 ? (this.life - this.age) / 0.25 : 1.0;
      for (const sp of this.spires) {
        const hh = sp.h * grow;
        const bx = this.x + sp.ox, bz = this.z + sp.oz;
        const tx = bx + Math.cos(sp.yaw) * Math.sin(sp.pitch) * hh;
        const tz = bz + Math.sin(sp.yaw) * Math.sin(sp.pitch) * hh;
        const ty = this.y + Math.cos(sp.pitch) * hh;
        append3DBeam(opaqueCubes, bx, this.y - 0.2, bz, tx, ty, tz, sp.w * fade, sp.w * fade, 0.4, [0.72, 0.94, 1.0, 1], 0.55);
        append3DBeam(additiveCubes, bx, this.y - 0.2, bz, tx, ty * 1.04, tz, sp.w * 1.35 * fade, sp.w * 1.35 * fade, 0.4, [0.35, 0.90, 1.0, 0.48 * fade], 1);
      }
      glowLights.push([[this.x, this.y + 1.8, this.z], [0.42, 0.92, 1.0], 38 * fade]);
    }
  }

  class BodyRepelSerpent {
    constructor(x, y, z, dx, dy, dz) {
      this.x = x; this.y = y; this.z = z;
      const l = Math.max(1e-6, Math.hypot(dx, dy, dz));
      this.dx = dx / l; this.dy = dy / l; this.dz = dz / l;
      this.speed = 38;
      this.life = 1.45;
      this.age = 0;
      this.trail = [];
      for (let i = 0; i < 8; i++) this.trail.push([x - this.dx * i * 0.65, y - this.dy * i * 0.65, z - this.dz * i * 0.65]);
    }
    update(dt, g) {
      this.age += dt;
      this.x += this.dx * this.speed * dt;
      this.y += this.dy * this.speed * dt;
      this.z += this.dz * this.speed * dt;
      const fl = g.world.getFloorHeight(this.x, this.z);
      if (this.y < fl + 0.95) {
        this.y = fl + 0.95;
        if (this.dy < 0) this.dy = 0;
      }
      this.trail.unshift([this.x, this.y + Math.sin(this.age * 24) * 0.32, this.z]);
      if (this.trail.length > 8) this.trail.pop();
      g.world.damageHousesSphere(this.x, this.y, this.z, 3.2, 195, "repel");
      const hitE = g.enemies.find((e) => e.alive && Math.hypot(e.x - this.x, e.y + 1.0 - this.y, e.z - this.z) < 2.6);
      if (hitE || this.age >= this.life || Math.abs(this.x) > ARENA_HALF_SIZE - 1 || Math.abs(this.z) > ARENA_HALF_SIZE - 1) {
        g.sounds.play("red_blast", 0.85, 0.08);
        g.addShake(0.55);
        g.world.carveFloor(this.x, this.z, 6.4, 1.8, [0.22, 0.14, 0.34], true, 12);
        g.rings.push(new RingWave3D(this.x, this.y, this.z, 0, 1, 0, 0.6, 8.8, 0.2, [0.68, 0.36, 1.0], 0.3));
        g.spheres.push(new ShockwaveSphere(this.x, this.y, this.z, 0.6, 7.2, [0.62, 0.28, 0.98], 0.28));
        g.damageEnemiesRadius(this.x, this.y, this.z, 7.8, 295, 28, "purple");
        return false;
      }
      return true;
    }
    append(opaqueCubes, opaqueSpheres, additiveCubes, additiveSpheres, glowLights) {
      for (let i = 0; i < this.trail.length; i++) {
        const p = this.trail[i];
        const s = (1.15 - i * 0.09);
        pushInst(opaqueSpheres, p[0], p[1], p[2], s, s * 0.88, s, STATIC_YAW, 0, 0, 0.68, 0.62, 0.72, 1, 0.25);
        pushInst(additiveSpheres, p[0], p[1], p[2], s * 1.45, s * 1.45, s * 1.45, STATIC_YAW, 0, 0, 0.65, 0.28, 1.0, 0.45, 2.0);
      }
      glowLights.push([[this.x, this.y, this.z], [0.68, 0.32, 1.0], 48]);
    }
  }

  class TrainDoors3D {
    constructor(x, y, z, h) {
      this.x = x; this.y = y; this.z = z;
      this.h = h;
      this.age = 0;
      this.slamTime = 0.22;
      this.life = 0.85;
      this.slammed = false;
    }
    update(dt, g) {
      this.age += dt;
      if (!this.slammed && this.age >= this.slamTime) {
        this.slammed = true;
        g.sounds.play("structure_break", 1.0);
        g.sounds.play("black_flash", 0.82);
        g.addShake(0.62);
        g.world.carveFloor(this.x, this.z, 6.2, 1.8, [0.06, 0.32, 0.20], true, 12);
        g.world.damageHousesSphere(this.x, this.y + 1.8, this.z, 7.0, 290, "repel");
        g.rings.push(new RingWave3D(this.x, this.y + 0.4, this.z, 0, 1, 0, 0.6, 9.5, 0.24, [0.22, 0.98, 0.62], 0.32));
        g.damageEnemiesRadius(this.x, this.y + 1.2, this.z, 7.5, 315, 26, "teal");
      }
      return this.age < this.life;
    }
    append(opaqueCubes, opaqueSpheres, additiveCubes, additiveSpheres, glowLights) {
      const p = Math.min(1, this.age / this.slamTime);
      const ease = p * p;
      const gap = 3.4 * (1 - ease) + 0.72;
      const fade = this.age > 0.62 ? (this.life - this.age) / 0.23 : 1.0;
      for (const side of [-1, 1]) {
        const [wx, wy, wz] = localToWorld(this.x, this.y, this.z, this.h, side * gap, 1.95, 0);
        pushInst(opaqueCubes, wx, wy, wz, 1.38, 3.8 * fade, 0.32, this.h, 0, 0, 0.14, 0.72, 0.48, 1, 0.35);
        // Gold Window & Caution Stripe
        const [gx, gy, gz] = localToWorld(this.x, this.y, this.z, this.h, side * gap, 2.45, 0);
        pushInst(opaqueCubes, gx, gy, gz, 0.78, 1.15 * fade, 0.36, this.h, 0, 0, 0.98, 0.88, 0.32, 1, 0.9);
        pushInst(additiveCubes, wx, wy, wz, 1.56, 3.95 * fade, 0.48, this.h, 0, 0, 0.22, 0.98, 0.62, 0.42 * fade, 1);
      }
      glowLights.push([[this.x, this.y + 2.0, this.z], [0.22, 0.98, 0.62], 58 * fade]);
    }
  }

  class BloodBuzzsaw {
    constructor(x, y, z, dx, dy, dz) {
      this.x = x; this.y = y; this.z = z;
      const l = Math.max(1e-6, Math.hypot(dx, dy, dz));
      this.dx = dx / l; this.dy = dy / l; this.dz = dz / l;
      this.speed = 34;
      this.age = 0;
      this.life = 1.35;
      this.tickAcc = 0;
    }
    update(dt, g) {
      this.age += dt;
      this.speed = Math.max(2.5, this.speed * (1 - 2.1 * dt));
      this.x += this.dx * this.speed * dt;
      this.y += this.dy * this.speed * dt;
      this.z += this.dz * this.speed * dt;
      const fl = g.world.getFloorHeight(this.x, this.z);
      if (this.y < fl + 1.15) this.y = fl + 1.15;
      this.tickAcc += dt;
      if (this.tickAcc >= 0.11) {
        this.tickAcc = 0;
        g.sounds.play("slash", 0.55, 0.12);
        g.world.damageHousesSphere(this.x, this.y, this.z, 3.6, 85, "erase", [this.dx, this.dy, this.dz], [0.98, 0.10, 0.24, 0.9]);
        g.damageEnemiesRadius(this.x, this.y, this.z, 3.9, 68, 8, "red");
      }
      if (this.age >= this.life) {
        g.rings.push(new RingWave3D(this.x, this.y, this.z, 0, 1, 0, 0.5, 5.8, 0.18, [1.0, 0.14, 0.28], 0.24));
        g.damageEnemiesRadius(this.x, this.y, this.z, 5.2, 130, 20, "red");
        return false;
      }
      return true;
    }
    append(opaqueCubes, opaqueSpheres, additiveCubes, additiveSpheres, glowLights) {
      const spin = this.age * 28;
      append3DRing(additiveCubes, this.x, this.y, this.z, 0.15, 0.95, 0.1, 2.35, 0.14, [1.0, 0.12, 0.26, 0.95], 16, spin);
      append3DRing(additiveCubes, this.x, this.y, this.z, -0.15, 0.95, -0.1, 1.55, 0.11, [1.0, 0.72, 0.78, 0.9], 12, -spin * 1.4);
      for (let k = 0; k < 4; k++) {
        const a = spin + (k * Math.PI) / 2;
        append3DBeam(additiveCubes, this.x - Math.cos(a) * 2.4, this.y, this.z - Math.sin(a) * 2.4, this.x + Math.cos(a) * 2.4, this.y, this.z + Math.sin(a) * 2.4, 0.1, 0.1, 0, [1.0, 0.2, 0.34, 0.85], 1);
      }
      glowLights.push([[this.x, this.y, this.z], [1.0, 0.12, 0.25], 54]);
    }
  }

  class UzumakiSpiral {
    constructor(tx, tz, floorY, nx, nz) {
      this.x = tx; this.z = tz;
      this.floorY = floorY;
      this.y = floorY + 5.8;
      this.nx = nx; this.nz = nz;
      this.age = 0;
      this.chargeDur = 0.48;
      this.life = 1.25;
      this.fired = false;
    }
    update(dt, g) {
      this.age += dt;
      if (!this.fired && this.age >= this.chargeDur) {
        this.fired = true;
        g.sounds.play("purple_launch", 1.0);
        g.sounds.play("structure_break", 0.95);
        g.addShake(0.95);
        g.world.carveFloor(this.x, this.z, 12.0, 2.9, [0.22, 0.05, 0.28], true, 17);
        this.floorY = g.world.getFloorHeight(this.x, this.z);
        g.world.damageHousesSphere(this.x, this.floorY + 2.5, this.z, 12.5, 480, "erase", [0, -1, 0], [0.85, 0.18, 0.65, 0.95]);
        g.damageEnemiesRadius(this.x, this.floorY + 1.5, this.z, 13.5, 460, 38, "purple");
        g.spheres.push(new ShockwaveSphere(this.x, this.floorY + 1.2, this.z, 1.4, 15.5, [0.78, 0.16, 0.95], 0.42));
        g.rings.push(new RingWave3D(this.x, this.floorY + 0.35, this.z, 0, 1, 0, 1.2, 17.5, 0.3, [0.95, 0.25, 0.68], 0.44, 20));
        spawnBlackFlashBolts(g.bolts, this.x, this.floorY + 1.8, this.z, 12, 11.5);
      }
      return this.age < this.life;
    }
    append(opaqueCubes, opaqueSpheres, additiveCubes, additiveSpheres, glowLights) {
      const fade = this.age > 0.85 ? (this.life - this.age) / 0.4 : 1.0;
      const spin = this.age * 14;
      pushInst(opaqueSpheres, this.x, this.y, this.z, 2.6 * fade, 2.6 * fade, 2.6 * fade, STATIC_YAW, 0, 0, 0.03, 0.01, 0.05, 1, 1);
      for (let k = 1; k <= 4; k++) {
        const rr = (1.1 + k * 0.92) * fade;
        const col = k % 2 === 0 ? [0.98, 0.22, 0.55, 0.88 * fade] : [0.75, 0.20, 1.0, 0.88 * fade];
        append3DRing(additiveCubes, this.x, this.y, this.z, this.nx, 0.2, this.nz, rr, 0.14, col, 16, spin * (k % 2 ? 1 : -1));
      }
      if (this.fired) {
        append3DBeam(additiveCubes, this.x, this.y, this.z, this.x, this.floorY, this.z, 2.2 * fade, 2.2 * fade, spin, [1.0, 0.85, 0.96, 0.92 * fade], 1);
        append3DBeam(additiveCubes, this.x, this.y, this.z, this.x, this.floorY, this.z, 4.4 * fade, 4.4 * fade, -spin, [0.82, 0.16, 0.95, 0.65 * fade], 1);
      }
      glowLights.push([[this.x, this.y - 2, this.z], [0.85, 0.22, 0.95], 150 * fade]);
    }
  }

  class NyoiStaffBeacon {
    constructor(x, z, floorY) {
      this.x = x; this.z = z;
      this.y = floorY;
      this.age = 0;
      this.life = 6.5;
    }
    update(dt) {
      this.age += dt;
      return this.age < this.life;
    }
    append(opaqueCubes, opaqueSpheres, additiveCubes, additiveSpheres, glowLights) {
      const fade = this.age > this.life - 0.5 ? (this.life - this.age) / 0.5 : 1.0;
      append3DBeam(opaqueCubes, this.x, this.y, this.z, this.x, this.y + 2.5, this.z, 0.11, 0.11, 0, [0.42, 0.24, 0.16, 1], 0.4);
      append3DBeam(additiveCubes, this.x, this.y, this.z, this.x, this.y + 2.6, this.z, 0.24, 0.24, this.age * 10, [0.22, 0.94, 1.0, 0.72 * fade], 1);
      append3DRing(additiveCubes, this.x, this.y + 0.18, this.z, 0, 1, 0, 1.15 + 0.2 * Math.sin(this.age * 10), 0.08, [0.28, 0.95, 1.0, 0.85 * fade], 12, this.age * 6);
      glowLights.push([[this.x, this.y + 1.6, this.z], [0.22, 0.94, 1.0], 42 * fade]);
    }
  }

  // ---------- Domain Expansions ----------
  class ActiveDomain {
    constructor(kind, cx, cy, cz) {
      this.kind = kind; // 'void' | 'shrine' | 'shadow_garden'
      this.cx = cx; this.cy = cy; this.cz = cz;
      this.age = 0;
      this.maxAge = 6.8;
      this.slashAcc = 0;
      this.tendrilAcc = 0;
    }
    get radius() {
      if (this.age < 0.55) {
        const p = this.age / 0.55;
        return 30 * (1 - Math.pow(1 - p, 3));
      }
      if (this.age > this.maxAge - 0.35) {
        const p = Math.max(0, (this.maxAge - this.age) / 0.35);
        return 30 * p;
      }
      return 30;
    }
    get mix() {
      return Math.min(1, this.age / 0.45) * Math.min(1, Math.max(0, (this.maxAge - this.age) / 0.35));
    }
    get tint() {
      if (this.kind === "shrine") return [1.35, 0.42, 0.48];
      if (this.kind === "shadow_garden") return [0.65, 0.48, 1.25];
      if (this.kind === "mutual_love") return [1.28, 0.72, 1.12];
      if (this.kind === "thunder_arena") return [0.52, 1.15, 1.35];
      if (this.kind === "iron_mountain") return [1.45, 0.62, 0.25];
      if (this.kind === "jackpot_fever") return [0.48, 1.35, 0.88];
      if (this.kind === "self_embodiment") return [0.78, 0.56, 1.35];
      if (this.kind === "womb_profusion") return [1.18, 0.45, 1.25];
      if (this.kind === "deadly_sentencing") return [1.28, 1.12, 0.58];
      if (this.kind === "ice_age") return [0.62, 1.22, 1.42];
      return [0.82, 0.80, 1.30];
    }
    update(dt, g) {
      this.age += dt;
      if (this.age >= this.maxAge) return false;
      const r = this.radius;

      if (this.kind === "void") {
        for (let k = 0; k < 4; k++) {
          const a = rand(0, TAU), dist = rand(6, Math.max(7, r - 2));
          const sx = this.cx + Math.cos(a) * dist;
          const sz = this.cz + Math.sin(a) * dist;
          const sy = this.cy + rand(1.2, 12);
          g.sparks.push(
            new SparkParticle(
              sx, sy, sz,
              -Math.sin(a) * 9.5, rand(-0.6, 0.6), Math.cos(a) * 9.5,
              0.11, [0.82, 0.86, 1.0, 0.85], 0.55, true, 4.5, 0
            )
          );
        }
      } else if (this.kind === "shrine") {
        this.slashAcc += dt;
        while (this.slashAcc >= 0.075) {
          this.slashAcc -= 0.075;
          const a = rand(0, TAU), dist = rand(3, Math.max(4, r - 2));
          const sx = this.cx + Math.cos(a) * dist;
          const sz = this.cz + Math.sin(a) * dist;
          const sy = this.cy + rand(0.6, 4.5);
          const da = rand(0, TAU);
          g.slashes.push(
            new SlashBlade3D(sx, sy, sz, Math.cos(da), rand(-0.35, 0.15), Math.sin(da), {
              roll: rand(-1.5, 1.5), width: 5.6, speed: 36, life: 0.22, dmg: 65,
            })
          );
          g.sounds.play("slash", 0.55, 0.09);
        }
      } else if (this.kind === "shadow_garden") {
        this.tendrilAcc += dt;
        if (this.tendrilAcc >= 0.24) {
          this.tendrilAcc = 0;
          for (const e of g.enemies) {
            if (!e.alive) continue;
            if (Math.hypot(e.x - this.cx, e.z - this.cz) <= r) {
              g.rings.push(new RingWave3D(e.x, e.y + 0.12, e.z, 0, 1, 0, 0.2, 2.2, 0.12, [0.55, 0.22, 0.98], 0.24));
              e.takeDamage(34);
              e.applyImpulse(rand(-2, 2), 4, rand(-2, 2), 0.25);
              if (!e.alive) g.onEnemyDefeated(e, "shadow");
            }
          }
        }
      } else if (this.kind === "mutual_love") {
        // Authentic Mutual Love: Infinite Copied Katanas striking enemies inside!
        this.slashAcc += dt;
        if (this.slashAcc >= 0.14) {
          this.slashAcc = 0;
          g.sounds.play("slash", 0.6, 0.08);
          for (const e of g.enemies) {
            if (!e.alive) continue;
            if (Math.hypot(e.x - this.cx, e.z - this.cz) <= r) {
              const da = rand(0, TAU);
              g.slashes.push(new SlashBlade3D(
                e.x - Math.cos(da) * 2.2, e.y + 1.2, e.z - Math.sin(da) * 2.2,
                Math.cos(da), rand(-0.2, 0.2), Math.sin(da),
                { roll: rand(-1.5, 1.5), width: 4.8, speed: 26, life: 0.2, dmg: 75, glow: [1.0, 0.28, 0.76] }
              ));
            }
          }
        }
      } else if (this.kind === "thunder_arena") {
        // Raijin Thunderstrike Field: Sky-to-ground lightning pillars!
        this.tendrilAcc += dt;
        if (this.tendrilAcc >= 0.15) {
          this.tendrilAcc = 0;
          let tx = this.cx + rand(-r * 0.8, r * 0.8);
          let tz = this.cz + rand(-r * 0.8, r * 0.8);
          const inRange = g.enemies.filter((e) => e.alive && Math.hypot(e.x - this.cx, e.z - this.cz) <= r);
          if (inRange.length > 0 && Math.random() < 0.75) {
            const pickE = inRange[Math.floor(Math.random() * inRange.length)];
            tx = pickE.x; tz = pickE.z;
          }
          const gy = g.world.getFloorHeight(tx, tz);
          g.bolts.push(new LightningBolt3D(tx + rand(-2, 2), this.cy + 16, tz + rand(-2, 2), tx, gy + 0.1, tz, {
            thickness: 0.19, duration: 0.22, segments: 9, jitter: 1.1, glow: [0.22, 0.92, 1.0, 0.96]
          }));
          g.rings.push(new RingWave3D(tx, gy + 0.2, tz, 0, 1, 0, 0.4, 5.2, 0.16, [0.3, 0.95, 1.0], 0.24));
          g.world.carveFloor(tx, tz, 3.6, 1.1, [0.08, 0.25, 0.36], true, 8);
          g.world.damageHousesSphere(tx, gy + 1.5, tz, 4.6, 120, "repel");
          g.damageEnemiesRadius(tx, gy + 1.0, tz, 5.0, 95, 16, "teal");
          g.sounds.play("thunder", 0.65, 0.1);
        }
      } else if (this.kind === "iron_mountain") {
        // Coffin of the Iron Mountain: Volcanic magma geysers!
        this.tendrilAcc += dt;
        if (this.tendrilAcc >= 0.26) {
          this.tendrilAcc = 0;
          const a = rand(0, TAU), dist = rand(3, Math.max(4, r - 3));
          const tx = this.cx + Math.cos(a) * dist, tz = this.cz + Math.sin(a) * dist;
          const gy = g.world.getFloorHeight(tx, tz);
          g.pillars.push(new FirePillar(tx, gy, tz));
          g.world.carveFloor(tx, tz, 3.8, 1.2, [0.45, 0.14, 0.04], true, 9);
          g.damageEnemiesRadius(tx, gy + 1.2, tz, 5.8, 115, 18, "flame");
          g.sounds.play("flame_boom", 0.55, 0.15);
        }
      } else if (this.kind === "jackpot_fever") {
        // Idle Death Gamble 777 Fever: Follows player & pulses emerald jackpot shockwaves!
        this.cx = g.camX; this.cy = g.world.getFloorHeight(g.camX, g.camZ); this.cz = g.camZ;
        this.tendrilAcc += dt;
        if (this.tendrilAcc >= 0.30) {
          this.tendrilAcc = 0;
          g.rings.push(new RingWave3D(this.cx, this.cy + 0.3, this.cz, 0, 1, 0, 0.6, 11.5, 0.2, [0.22, 0.98, 0.62], 0.3, 18));
          g.damageEnemiesRadius(this.cx, this.cy + 1.0, this.cz, 11.5, 85, 18, "teal");
          g.sounds.play("infinity_toggle", 0.5, 0.2);
        }
      } else if (this.kind === "self_embodiment") {
        // Self-Embodiment of Perfection: Touching every soul in the palm of Mahito's hands!
        this.tendrilAcc += dt;
        if (this.tendrilAcc >= 0.24) {
          this.tendrilAcc = 0;
          for (const e of g.enemies) {
            if (!e.alive || Math.hypot(e.x - this.cx, e.z - this.cz) > r) continue;
            g.rings.push(new RingWave3D(e.x, e.y + 1.0, e.z, 0, 1, 0, 0.3, 2.8, 0.14, [0.72, 0.38, 1.0], 0.22));
            e.takeDamage(56);
            if (!e.alive) g.onEnemyDefeated(e, "purple");
          }
          g.sounds.play("slash", 0.45, 0.14);
        }
      } else if (this.kind === "womb_profusion") {
        // Womb Profusion: Open-Barrier Anti-Gravity Cursed Totem Slam!
        this.tendrilAcc += dt;
        if (this.tendrilAcc >= 0.34) {
          this.tendrilAcc = 0;
          g.sounds.play("blue_cast", 0.62, 0.16);
          g.rings.push(new RingWave3D(this.cx, this.cy + 0.35, this.cz, 0, 1, 0, r * 0.92, 1.2, 0.24, [0.85, 0.24, 1.0], 0.3, 22));
          g.world.carveFloor(this.cx + rand(-8, 8), this.cz + rand(-8, 8), 4.5, 1.1, [0.24, 0.06, 0.32], true, 8);
          for (const e of g.enemies) {
            if (!e.alive || Math.hypot(e.x - this.cx, e.z - this.cz) > r) continue;
            e.takeDamage(68);
            e.applyImpulse(0, -14, 0, 0.35);
            if (!e.alive) g.onEnemyDefeated(e, "purple");
          }
        }
      } else if (this.kind === "deadly_sentencing") {
        // Deadly Sentencing: Judgeman Confiscation & Death Penalty!
        this.tendrilAcc += dt;
        if (this.tendrilAcc >= 0.35) {
          this.tendrilAcc = 0;
          g.rings.push(new RingWave3D(this.cx, this.cy + 0.25, this.cz, 0, 1, 0, 1.0, r * 0.9, 0.18, [1.0, 0.86, 0.28], 0.32, 20));
          for (const e of g.enemies) {
            if (!e.alive || Math.hypot(e.x - this.cx, e.z - this.cz) > r) continue;
            e.takeDamage(45);
            if (!e.alive) g.onEnemyDefeated(e, "flame");
          }
        }
      } else if (this.kind === "ice_age") {
        // Uraume Frost Calm Ice Age: Spawns 3D Crystal Glaciers across the domain!
        this.tendrilAcc += dt;
        if (this.tendrilAcc >= 0.26) {
          this.tendrilAcc = 0;
          const a = rand(0, TAU), dist = rand(3.5, Math.max(4.5, r - 3));
          const tx = this.cx + Math.cos(a) * dist, tz = this.cz + Math.sin(a) * dist;
          const gy = g.world.getFloorHeight(tx, tz);
          if (g.constructs) g.constructs.push(new IceGlacier3D(tx, tz, gy, 1.1, 1.8));
          g.damageEnemiesRadius(tx, gy + 1.0, tz, 4.8, 78, 12, "teal");
        }
      }
      return true;
    }
    append(opaqueCubes, opaqueSpheres, additiveCubes, additiveSpheres, glowLights, enemies) {
      const r = this.radius;
      if (this.kind === "void") {
        const d2 = r * 2;
        pushInst(opaqueSpheres, this.cx, this.cy, this.cz, d2, d2, d2, STATIC_YAW, 0, 0, 0.02, 0.015, 0.045, 1, 1.0);
        const bhy = this.cy + 10.8;
        pushInst(opaqueSpheres, this.cx, bhy, this.cz, 6.6, 6.6, 6.6, STATIC_YAW, 0, 0, 0.01, 0.01, 0.02, 1, 1.0);
        pushInst(additiveSpheres, this.cx, bhy, this.cz, 7.4, 7.4, 7.4, STATIC_YAW, 0, 0, 0.92, 0.86, 1.0, 0.72, 2.0);
        append3DRing(additiveCubes, this.cx, bhy, this.cz, 0.15, 0.96, 0.1, 5.4, 0.14, [0.95, 0.92, 1.0, 0.9], 20, this.age * 3);
        append3DRing(additiveCubes, this.cx, bhy, this.cz, -0.25, 0.9, 0.2, 7.2, 0.1, [0.58, 0.72, 1.0, 0.72], 20, -this.age * 2);
        glowLights.push([[this.cx, bhy, this.cz], [0.68, 0.55, 1.0], 170]);
      } else if (this.kind === "shrine") {
        const rise = (1 - Math.min(1, this.age / 0.5)) * -9.0;
        const oy = this.cy + rise;
        const b = (lx, ly, lz, sx, sy, sz, col, em = 0) =>
          pushInst(opaqueCubes, this.cx + lx, oy + ly, this.cz + lz, sx, sy, sz, STATIC_YAW, 0, 0, col[0], col[1], col[2], 1, em);
        const st = [0.14, 0.12, 0.14];
        const cr = [0.58, 0.09, 0.14];
        const bn = [0.84, 0.80, 0.73];
        b(0, 0.45, 0, 8.6, 0.9, 8.6, st);
        b(0, 1.15, 0, 6.8, 0.6, 6.8, st);
        b(0, 3.4, 0, 3.6, 4.1, 3.6, [0.07, 0.05, 0.07]);
        for (const px of [-2.5, 2.5]) {
          for (const pz of [-2.5, 2.5]) b(px, 3.5, pz, 0.58, 4.3, 0.58, cr);
        }
        const skOffs = [[2.1, 0], [-2.1, 0], [0, 2.1], [0, -2.1]];
        for (const [kx, kz] of skOffs) {
          b(kx, 3.7, kz, 1.5, 1.7, 1.5, bn);
          b(kx * 1.15, 3.25, kz * 1.15, 0.75, 0.35, 0.75, [1.0, 0.12, 0.2], 1);
        }
        b(0, 5.95, 0, 9.2, 0.65, 9.2, [0.10, 0.08, 0.10]);
        b(0, 6.55, 0, 7.2, 0.55, 7.2, cr);
        b(0, 7.45, 0, 5.4, 1.2, 5.4, [0.10, 0.08, 0.10]);
        b(0, 8.35, 0, 2.8, 0.8, 2.8, bn);
        append3DRing(additiveCubes, this.cx, this.cy + 0.15, this.cz, 0, 1, 0, r * 0.95, 0.18, [1.0, 0.16, 0.26, 0.75], 24, this.age);
        glowLights.push([[this.cx, oy + 4.5, this.cz], [1.0, 0.14, 0.24], 190]);
      } else if (this.kind === "shadow_garden") {
        const w = r * 1.85;
        pushInst(opaqueCubes, this.cx, this.cy + 0.04, this.cz, w, 0.08, w, STATIC_YAW, 0, 0, 0.02, 0.015, 0.035, 1, 1);
        append3DRing(additiveCubes, this.cx, this.cy + 0.16, this.cz, 0, 1, 0, r * 0.92, 0.18, [0.58, 0.26, 1.0, 0.82], 24, -this.age * 1.5);
        for (let k = 0; k < 8; k++) {
          const vy = this.cy + 0.9 + k * 0.95;
          const sway = Math.sin(this.age * 2.5 + k * 0.6) * 0.35;
          pushInst(opaqueCubes, this.cx + sway, vy, this.cz, 0.95, 0.68, 0.95, STATIC_YAW, 0, 0, 0.78, 0.75, 0.82, 1, 0);
          pushInst(opaqueCubes, this.cx + sway - 1.5, vy - 0.1, this.cz, 2.1, 0.2, 0.28, STATIC_YAW, 0, 0.25, 0.72, 0.68, 0.78, 1, 0);
          pushInst(opaqueCubes, this.cx + sway + 1.5, vy - 0.1, this.cz, 2.1, 0.2, 0.28, STATIC_YAW, 0, -0.25, 0.72, 0.68, 0.78, 1, 0);
        }
        for (const e of enemies) {
          if (e.alive && Math.hypot(e.x - this.cx, e.z - this.cz) <= r) {
            append3DBeam(opaqueCubes, e.x, this.cy, e.z, e.x, e.y + 1.6, e.z, 0.22, 0.22, this.age * 4, [0.03, 0.02, 0.06, 1], 1);
          }
        }
        glowLights.push([[this.cx, this.cy + 5, this.cz], [0.55, 0.25, 1.0], 145]);
      } else if (this.kind === "mutual_love") {
        append3DRing(additiveCubes, this.cx, this.cy + 0.2, this.cz, 0, 1, 0, r * 0.95, 0.18, [1.0, 0.42, 0.82, 0.85], 24, this.age);
        // Overhead Sacred Knot Rings
        const ky = this.cy + 11.5;
        append3DRing(additiveCubes, this.cx, ky, this.cz, 0.3, 0.9, 0.2, 6.2, 0.16, [1.0, 0.65, 0.9, 0.85], 18, this.age * 2);
        append3DRing(additiveCubes, this.cx, ky, this.cz, -0.3, 0.9, -0.2, 6.2, 0.16, [1.0, 0.35, 0.78, 0.85], 18, -this.age * 2);
        // Field of 24 Planted Cursed Katanas
        for (let k = 0; k < 24; k++) {
          const ang = k * 2.39996;
          const dist = 3.2 + (k / 24) * (r * 0.82);
          const kx = this.cx + Math.cos(ang) * dist;
          const kz = this.cz + Math.sin(ang) * dist;
          append3DBeam(opaqueCubes, kx, this.cy, kz, kx + 0.15, this.cy + 1.55, kz, 0.06, 0.11, k, [0.92, 0.95, 1.0, 1], 0.8);
          append3DBeam(opaqueCubes, kx + 0.08, this.cy + 1.15, kz, kx + 0.22, this.cy + 1.18, kz, 0.28, 0.06, k, [0.95, 0.78, 0.32, 1], 0.6);
          append3DBeam(additiveCubes, kx, this.cy, kz, kx + 0.15, this.cy + 1.55, kz, 0.12, 0.18, k, [1.0, 0.32, 0.78, 0.45], 1);
        }
        glowLights.push([[this.cx, this.cy + 6, this.cz], [1.0, 0.38, 0.78], 165]);
      } else if (this.kind === "thunder_arena") {
        append3DRing(additiveCubes, this.cx, this.cy + 0.22, this.cz, 0, 1, 0, r * 0.95, 0.2, [0.22, 0.92, 1.0, 0.88], 24, this.age * 2.5);
        const sy = this.cy + 15.5;
        pushInst(additiveSpheres, this.cx, sy, this.cz, 8.5, 3.2, 8.5, STATIC_YAW, 0, 0, 0.15, 0.75, 1.0, 0.65, 2.0);
        append3DRing(additiveCubes, this.cx, sy, this.cz, 0, 1, 0, 8.2, 0.18, [0.45, 0.95, 1.0, 0.82], 20, -this.age * 4);
        glowLights.push([[this.cx, sy - 4, this.cz], [0.22, 0.90, 1.0], 185]);
      } else if (this.kind === "iron_mountain") {
        append3DRing(additiveCubes, this.cx, this.cy + 0.22, this.cz, 0, 1, 0, r * 0.95, 0.24, [1.0, 0.38, 0.08, 0.88], 24, this.age * 1.5);
        append3DRing(additiveCubes, this.cx, this.cy + 0.25, this.cz, 0, 1, 0, r * 0.55, 0.2, [1.0, 0.72, 0.18, 0.8], 18, -this.age * 2);
        glowLights.push([[this.cx, this.cy + 5, this.cz], [1.0, 0.42, 0.08], 195]);
      } else if (this.kind === "jackpot_fever") {
        append3DRing(additiveCubes, this.cx, this.cy + 0.22, this.cz, 0, 1, 0, 10.5, 0.22, [0.22, 0.98, 0.62, 0.9], 22, this.age * 5);
        append3DRing(additiveCubes, this.cx, this.cy + 1.8, this.cz, 0.2, 0.95, 0.1, 2.4, 0.12, [1.0, 0.88, 0.28, 0.9], 16, -this.age * 7);
        glowLights.push([[this.cx, this.cy + 2.5, this.cz], [0.22, 0.98, 0.62], 160]);
      } else if (this.kind === "self_embodiment") {
        const d2 = r * 2;
        pushInst(opaqueSpheres, this.cx, this.cy, this.cz, d2, d2, d2, STATIC_YAW, 0, 0, 0.025, 0.015, 0.045, 1, 1.0);
        // Giant Interlocking Soul Hands Cathedral
        for (let k = 0; k < 12; k++) {
          const ang = (k / 12) * TAU + this.age * 0.2;
          const px = this.cx + Math.cos(ang) * 7.5;
          const pz = this.cz + Math.sin(ang) * 7.5;
          append3DBeam(opaqueCubes, px, this.cy, pz, this.cx + Math.cos(ang) * 3.2, this.cy + 8.5, this.cz + Math.sin(ang) * 3.2, 0.72, 0.72, ang, [0.72, 0.68, 0.78, 1], 0.2);
          for (let f = -1; f <= 1; f++) {
            append3DBeam(opaqueCubes, this.cx + Math.cos(ang) * 3.2, this.cy + 8.5, this.cz + Math.sin(ang) * 3.2, this.cx + Math.cos(ang + f * 0.2) * 1.2, this.cy + 11.2, this.cz + Math.sin(ang + f * 0.2) * 1.2, 0.28, 0.28, 0, [0.78, 0.74, 0.84, 1], 0.3);
          }
        }
        append3DRing(additiveCubes, this.cx, this.cy + 0.2, this.cz, 0, 1, 0, r * 0.92, 0.2, [0.68, 0.36, 1.0, 0.85], 24, this.age * 1.5);
        glowLights.push([[this.cx, this.cy + 7, this.cz], [0.68, 0.36, 1.0], 175]);
      } else if (this.kind === "womb_profusion") {
        // Towering Cursed Spirit Totem Pillar
        const rise = (1 - Math.min(1, this.age / 0.45)) * -10.0;
        const oy = this.cy + rise;
        pushInst(opaqueCubes, this.cx, oy + 5.5, this.cz, 3.8, 11.0, 3.8, STATIC_YAW, 0, 0, 0.12, 0.05, 0.14, 1, 0.1);
        for (let lv = 0; lv < 5; lv++) {
          const ly = oy + 1.8 + lv * 2.1;
          for (let s = 0; s < 4; s++) {
            const a = (s * Math.PI) / 2 + lv * 0.4;
            pushInst(opaqueCubes, this.cx + Math.cos(a) * 2.1, ly, this.cz + Math.sin(a) * 2.1, 1.35, 1.25, 1.35, a, 0, 0, 0.62, 0.48, 0.56, 1, 0.2);
            pushInst(additiveCubes, this.cx + Math.cos(a) * 2.5, ly, this.cz + Math.sin(a) * 2.5, 0.55, 0.32, 0.55, a, 0, 0, 0.92, 0.22, 0.95, 0.85, 1);
          }
        }
        append3DRing(additiveCubes, this.cx, this.cy + 0.22, this.cz, 0, 1, 0, r * 0.95, 0.22, [0.85, 0.22, 0.98, 0.85], 24, -this.age * 2);
        glowLights.push([[this.cx, oy + 6.5, this.cz], [0.85, 0.22, 0.98], 190]);
      } else if (this.kind === "deadly_sentencing") {
        // Courtroom Barrier + Towering Judgeman & Golden Scales of Justice
        append3DRing(additiveCubes, this.cx, this.cy + 0.2, this.cz, 0, 1, 0, r * 0.95, 0.2, [1.0, 0.86, 0.28, 0.88], 24, this.age);
        const jy = this.cy + 6.5;
        pushInst(opaqueCubes, this.cx, jy - 1.5, this.cz, 2.6, 5.5, 2.2, STATIC_YAW, 0, 0, 0.08, 0.08, 0.11, 1, 0.2);
        const tilt = Math.sin(this.age * 2.2) * 0.18;
        const lx = this.cx - 4.2, rx = this.cx + 4.2;
        append3DBeam(opaqueCubes, lx, jy + 2.2 - tilt * 3, this.cz, rx, jy + 2.2 + tilt * 3, this.cz, 0.22, 0.22, 0, [0.98, 0.84, 0.25, 1], 1);
        append3DRing(additiveCubes, lx, jy + 0.5 - tilt * 3, this.cz, 0, 1, 0, 1.55, 0.12, [1.0, 0.88, 0.32, 0.9], 14, this.age * 3);
        append3DRing(additiveCubes, rx, jy + 0.5 + tilt * 3, this.cz, 0, 1, 0, 1.55, 0.12, [1.0, 0.88, 0.32, 0.9], 14, -this.age * 3);
        // Courtroom Guillotine/Podium Pillars
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * TAU;
          const px = this.cx + Math.cos(a) * (r * 0.72), pz = this.cz + Math.sin(a) * (r * 0.72);
          append3DBeam(opaqueCubes, px, this.cy, pz, px, this.cy + 4.2, pz, 0.55, 0.55, 0, [0.28, 0.20, 0.14, 1], 0.1);
        }
        glowLights.push([[this.cx, jy + 2, this.cz], [1.0, 0.86, 0.30], 175]);
      } else if (this.kind === "ice_age") {
        append3DRing(additiveCubes, this.cx, this.cy + 0.22, this.cz, 0, 1, 0, r * 0.95, 0.22, [0.45, 0.94, 1.0, 0.9], 24, this.age * 2);
        append3DRing(additiveCubes, this.cx, this.cy + 9.5, this.cz, 0, 1, 0, r * 0.55, 0.18, [0.68, 0.96, 1.0, 0.82], 20, -this.age * 3);
        glowLights.push([[this.cx, this.cy + 5.5, this.cz], [0.45, 0.94, 1.0], 185]);
      }
    }
  }

  // 3D Japanese Kei-Truck Construct for Fumihiko Takaba's "Truck-Kun Impact!"
  class TakabaTruck3D {
    constructor(x, y, z, dx, dz) {
      const hl = Math.max(1e-5, Math.hypot(dx, dz));
      this.dx = dx / hl;
      this.dz = dz / hl;
      this.yaw = Math.atan2(this.dz, this.dx);
      this.x = x;
      this.y = y;
      this.z = z;
      this.speed = 36.0;
      this.age = 0;
      this.life = 1.45;
      this.hitSet = new Set();
    }
    update(dt, g) {
      this.age += dt;
      if (this.age >= this.life) return false;
      this.x += this.dx * this.speed * dt;
      this.z += this.dz * this.speed * dt;
      if (Math.abs(this.x) > ARENA_HALF_SIZE - 1.5 || Math.abs(this.z) > ARENA_HALF_SIZE - 1.5) return false;
      this.y = g.world.getFloorHeight(this.x, this.z);
      g.world.damageHousesSphere(this.x, this.y + 1.4, this.z, 3.8, 320, "repel");
      for (const e of g.enemies) {
        if (!e.alive || this.hitSet.has(e)) continue;
        if (Math.hypot(e.x - this.x, e.z - this.z) < 3.6) {
          this.hitSet.add(e);
          e.takeDamage(340);
          e.applyImpulse(this.dx * 28, 19, this.dz * 28, 1.1);
          g.rings.push(new RingWave3D(e.x, e.y + 1.0, e.z, this.dx, 0.2, this.dz, 0.4, 5.5, 0.2, [1.0, 0.85, 0.25], 0.28));
          if (!e.alive) g.onEnemyDefeated(e, "flame");
        }
      }
      return true;
    }
    append(opaqueCubes, _opaqueSpheres, additiveCubes, _additiveSpheres, glowLights) {
      const fx = this.dx, fz = this.dz;
      const rx = -fz, rz = fx;
      // White Cargo Bed & Front Cab
      pushInst(opaqueCubes, this.x - fx * 0.6, this.y + 1.15, this.z - fz * 0.6, 2.3, 1.45, 3.2, this.yaw, 0, 0, 0.96, 0.97, 0.99, 1, 0.15);
      pushInst(opaqueCubes, this.x + fx * 1.45, this.y + 1.35, this.z + fz * 1.45, 2.2, 1.85, 1.45, this.yaw, 0, 0, 0.94, 0.96, 1.0, 1, 0.18);
      // Cyan Windshield
      pushInst(opaqueCubes, this.x + fx * 2.12, this.y + 1.62, this.z + fz * 2.12, 1.9, 0.78, 0.18, this.yaw, 0, 0, 0.32, 0.82, 0.98, 1, 0.65);
      // 4 Black Wheels
      for (const s of [-1, 1]) {
        for (const fb of [-1.3, 1.35]) {
          pushInst(opaqueCubes, this.x + fx * fb + rx * s * 1.15, this.y + 0.42, this.z + fz * fb + rz * s * 1.15, 0.36, 0.82, 0.82, this.yaw, 0, 0, 0.10, 0.11, 0.14, 1, 0.05);
        }
        // Blazing Golden Headlights
        pushInst(additiveCubes, this.x + fx * 2.22 + rx * s * 0.72, this.y + 0.95, this.z + fz * 2.22 + rz * s * 0.72, 0.35, 0.28, 0.25, this.yaw, 0, 0, 1.0, 0.92, 0.35, 0.95, 1.0);
      }
      glowLights.push([[this.x + fx * 2.4, this.y + 1.2, this.z + fz * 2.4], [1.0, 0.9, 0.35], 65]);
    }
  }

  window.JJKEntities = {
    PLAYABLE_CHARACTERS,
    SPECIAL_NPC_TYPES,
    dirToYawPitch,
    orthoBasis,
    append3DBeam,
    append3DRing,
    appendFirstPersonHands,
    spawnBlackFlashBolts,
    Enemy,
    SparkParticle,
    RingWave3D,
    ShockwaveSphere,
    LightningBolt3D,
    SlashBlade3D,
    BlueOrb,
    RedProjectile,
    HollowPurpleProjectile,
    FireArrowProjectile,
    FirePillar,
    DelayedDivergentImpact,
    NueShikigami,
    DivineDogShikigami,
    MaxElephantShikigami,
    RikaShikigami,
    EMWaveProjectile,
    SupernovaOrb,
    MaximumMeteor,
    CursedNailProjectile,
    IceGlacier3D,
    BodyRepelSerpent,
    TrainDoors3D,
    BloodBuzzsaw,
    UzumakiSpiral,
    NyoiStaffBeacon,
    TakabaTruck3D,
    ActiveDomain,
  };
})();
