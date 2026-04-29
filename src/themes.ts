export interface Theme {
  word: string;
  category: string;
  forbidden: string[];
  difficulty: "easy" | "medium" | "hard";
}

export const themes: Theme[] = [
  // --- Easy ---
  {
    word: "海",
    category: "自然",
    forbidden: ["水", "波", "泳ぐ"],
    difficulty: "easy",
  },
  {
    word: "音楽",
    category: "芸術",
    forbidden: ["歌", "楽器", "音"],
    difficulty: "easy",
  },
  {
    word: "火",
    category: "自然",
    forbidden: ["熱", "燃える", "炎"],
    difficulty: "easy",
  },
  {
    word: "学校",
    category: "教育",
    forbidden: ["先生", "生徒", "授業"],
    difficulty: "easy",
  },
  {
    word: "料理",
    category: "生活",
    forbidden: ["食べる", "味", "材料"],
    difficulty: "easy",
  },
  {
    word: "花",
    category: "自然",
    forbidden: ["きれい", "植物", "香り"],
    difficulty: "easy",
  },
  {
    word: "雨",
    category: "天気",
    forbidden: ["傘", "濡れる", "曇り"],
    difficulty: "easy",
  },
  {
    word: "本",
    category: "文化",
    forbidden: ["読む", "ページ", "図書館"],
    difficulty: "easy",
  },

  // --- Medium ---
  {
    word: "自由",
    category: "概念",
    forbidden: ["解放", "拘束", "権利"],
    difficulty: "medium",
  },
  {
    word: "冬",
    category: "季節",
    forbidden: ["寒い", "雪", "氷"],
    difficulty: "medium",
  },
  {
    word: "旅行",
    category: "レジャー",
    forbidden: ["飛行機", "観光", "出発"],
    difficulty: "medium",
  },
  {
    word: "勇気",
    category: "心",
    forbidden: ["勇敢", "恐怖", "英雄"],
    difficulty: "medium",
  },
  {
    word: "夢",
    category: "心",
    forbidden: ["寝る", "睡眠", "希望"],
    difficulty: "medium",
  },
  {
    word: "空港",
    category: "場所",
    forbidden: ["飛行機", "搭乗", "旅客"],
    difficulty: "medium",
  },
  {
    word: "城",
    category: "建物",
    forbidden: ["王", "騎士", "中世"],
    difficulty: "medium",
  },

  // --- Hard ---
  {
    word: "郷愁",
    category: "感情",
    forbidden: ["過去", "懐かしい", "思い出"],
    difficulty: "hard",
  },
  {
    word: "静寂",
    category: "状態",
    forbidden: ["静か", "音", "平和"],
    difficulty: "hard",
  },
  {
    word: "重力",
    category: "科学",
    forbidden: ["落ちる", "重さ", "引力"],
    difficulty: "hard",
  },
  {
    word: "孤独",
    category: "感情",
    forbidden: ["一人", "寂しい", "独り"],
    difficulty: "hard",
  },
  {
    word: "正義",
    category: "社会",
    forbidden: ["公平", "法律", "裁判"],
    difficulty: "hard",
  },
  {
    word: "輝き",
    category: "光",
    forbidden: ["光", "明るい", "輝く"],
    difficulty: "hard",
  },
  {
    word: "調和",
    category: "概念",
    forbidden: ["バランス", "和", "統一"],
    difficulty: "hard",
  },
];

export function selectRandomThemes(count: number): Theme[] {
  const shuffled = [...themes].sort(() => Math.random() - 0.5);
  const selected: Theme[] = [];
  const difficulties: Theme["difficulty"][] = [
    "easy", "easy", "easy",
    "medium", "medium", "medium",
    "hard", "hard", "hard", "hard",
  ];

  for (let i = 0; i < count; i++) {
    const targetDiff = difficulties[i];
    const pool = shuffled.filter(
      (t) => !selected.includes(t) && t.difficulty === targetDiff,
    );
    const fallback = shuffled.filter((t) => !selected.includes(t));

    const pick = pool.length > 0 ? pool : fallback;
    if (pick.length > 0) {
      selected.push(pick[Math.floor(Math.random() * pick.length)]);
    }
  }

  return selected;
}
