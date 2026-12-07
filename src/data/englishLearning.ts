import type {
  EnglishChannel,
  EnglishLessonTopic,
  EnglishLevel,
  EnglishSkillCategory,
} from "../types";

export const ENGLISH_LEVELS: EnglishLevel[] = ["Beginner", "Intermediate", "Advanced"];

export const ENGLISH_SKILL_CATEGORIES: EnglishSkillCategory[] = [
  "Speaking",
  "Grammar",
  "Vocabulary",
  "Pronunciation",
  "Listening",
];

export const ENGLISH_CHANNELS: EnglishChannel[] = [
  {
    id: "bbc-learning-english",
    name: "BBC Learning English",
    handle: "@bbclearningenglish",
    url: "https://www.youtube.com/@bbclearningenglish",
    description:
      "Structured 6-Minute English discussions, workplace grammar, news vocabulary, and clear British pronunciation lessons.",
    levels: ["Beginner", "Intermediate", "Advanced"],
    skills: ["Listening", "Vocabulary", "Grammar", "Pronunciation"],
  },
  {
    id: "english-with-lucy",
    name: "English with Lucy",
    handle: "@EnglishwithLucy",
    url: "https://www.youtube.com/@EnglishwithLucy",
    description:
      "Modern British English speaking fluency, natural conversational idioms, C1/C2 vocabulary upgrades, and clear pronunciation drills.",
    levels: ["Intermediate", "Advanced"],
    skills: ["Speaking", "Pronunciation", "Vocabulary", "Grammar"],
  },
  {
    id: "voa-learning-english",
    name: "VOA Learning English",
    handle: "@VOALearningEnglish",
    url: "https://www.youtube.com/@VOALearningEnglish",
    description:
      "Paced American English stories, everyday dialogues, and current-affairs listening practice tailored for learners building comprehension.",
    levels: ["Beginner", "Intermediate"],
    skills: ["Listening", "Vocabulary", "Speaking"],
  },
  {
    id: "rachels-english",
    name: "Rachel's English",
    handle: "@rachelsenglish",
    url: "https://www.youtube.com/@rachelsenglish",
    description:
      "Detailed American English phonetics, connected speech, mouth placement, stress patterns, and real-conversation listening breakdowns.",
    levels: ["Intermediate", "Advanced"],
    skills: ["Pronunciation", "Speaking", "Listening"],
  },
  {
    id: "englishclass101",
    name: "EnglishClass101",
    handle: "@EnglishClass101",
    url: "https://www.youtube.com/@EnglishClass101",
    description:
      "Step-by-step guided lessons covering daily phrases, essential grammar structures, listening comprehension tests, and practical vocabulary.",
    levels: ["Beginner", "Intermediate"],
    skills: ["Vocabulary", "Listening", "Grammar", "Speaking"],
  },
  {
    id: "learn-english-lets-talk",
    name: "Learn English with Let's Talk",
    handle: "@letstalk",
    url: "https://www.youtube.com/@letstalk",
    description:
      "Practical spoken English coaching for interviews, office communication, grammar fixes, and confident everyday speaking.",
    levels: ["Beginner", "Intermediate", "Advanced"],
    skills: ["Speaking", "Grammar", "Vocabulary"],
  },
];

function buildChannelTopicSearch(channelHandle: string, topicQuery: string): string {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(
    `${channelHandle} ${topicQuery}`
  )}`;
}

export const ENGLISH_LESSON_TOPICS: EnglishLessonTopic[] = [
  {
    id: "eng-beg-speak-1",
    title: "Daily Self-Introduction & Everyday Small Talk",
    level: "Beginner",
    skill: "Speaking",
    channelId: "englishclass101",
    channelName: "EnglishClass101",
    channelUrl: "https://www.youtube.com/@EnglishClass101",
    youtubeSearchUrl: buildChannelTopicSearch(
      "EnglishClass101",
      "daily English conversation practice beginner speaking"
    ),
    summary:
      "Practice clear greetings, introducing your college major, and answering common everyday conversation starters.",
    practiceTip: "Record a 60-second self-introduction aloud and replay to check clarity and pacing.",
  },
  {
    id: "eng-beg-gram-1",
    title: "Present, Past & Future Tense Foundations",
    level: "Beginner",
    skill: "Grammar",
    channelId: "learn-english-lets-talk",
    channelName: "Learn English with Let's Talk",
    channelUrl: "https://www.youtube.com/@letstalk",
    youtubeSearchUrl: buildChannelTopicSearch(
      "Learn English with Let's Talk",
      "all English tenses grammar explained"
    ),
    summary:
      "Master verb tenses cleanly so you can describe past academic projects and future career plans accurately.",
    practiceTip: "Write 5 sentences about a project you built using past simple and present perfect.",
  },
  {
    id: "eng-beg-list-1",
    title: "Slow-Paced News & Everyday Listening Comprehension",
    level: "Beginner",
    skill: "Listening",
    channelId: "voa-learning-english",
    channelName: "VOA Learning English",
    channelUrl: "https://www.youtube.com/@VOALearningEnglish",
    youtubeSearchUrl: buildChannelTopicSearch(
      "VOA Learning English",
      "learning English stories everyday grammar"
    ),
    summary:
      "Train your ear to catch sentence rhythm and key ideas without getting lost in rapid speech.",
    practiceTip: "Listen once without captions, then once with captions, and note 5 new phrases.",
  },
  {
    id: "eng-beg-vocab-1",
    title: "Core Campus & Workplace Vocabulary Builder",
    level: "Beginner",
    skill: "Vocabulary",
    channelId: "bbc-learning-english",
    channelName: "BBC Learning English",
    channelUrl: "https://www.youtube.com/@bbclearningenglish",
    youtubeSearchUrl: buildChannelTopicSearch(
      "BBC Learning English",
      "English in a minute everyday vocabulary"
    ),
    summary:
      "Build high-frequency verbs, phrasal verbs, and polite transitions used in classrooms and internships.",
    practiceTip: "Create 3 sample interview sentences using newly learned transition phrases.",
  },
  {
    id: "eng-int-pron-1",
    title: "Vowel Clarity, Word Stress & Connected Speech",
    level: "Intermediate",
    skill: "Pronunciation",
    channelId: "rachels-english",
    channelName: "Rachel's English",
    channelUrl: "https://www.youtube.com/@rachelsenglish",
    youtubeSearchUrl: buildChannelTopicSearch(
      "Rachel's English",
      "American English pronunciation connected speech"
    ),
    summary:
      "Improve intelligibility by learning syllable stress, linking words smoothly, and avoiding rushed endings.",
    practiceTip: "Shadow 2 minutes of speech line by line, matching rhythm and stressed words.",
  },
  {
    id: "eng-int-speak-1",
    title: "Interview Fluency & Confident Spoken Responses",
    level: "Intermediate",
    skill: "Speaking",
    channelId: "learn-english-lets-talk",
    channelName: "Learn English with Let's Talk",
    channelUrl: "https://www.youtube.com/@letstalk",
    youtubeSearchUrl: buildChannelTopicSearch(
      "Learn English with Let's Talk",
      "fluent English speaking interview communication"
    ),
    summary:
      "Structure clear answers for HR interviews, group discussions, and internship stand-ups without hesitation.",
    practiceTip: "Answer 'Tell me about your favorite project' using Situation–Action–Result in 90 seconds.",
  },
  {
    id: "eng-int-list-1",
    title: "6 Minute English: Real-World Discussions & Note-Taking",
    level: "Intermediate",
    skill: "Listening",
    channelId: "bbc-learning-english",
    channelName: "BBC Learning English",
    channelUrl: "https://www.youtube.com/@bbclearningenglish",
    youtubeSearchUrl: buildChannelTopicSearch("BBC Learning English", "6 Minute English"),
    summary:
      "Follow natural two-speaker discussions on technology, science, and workplace habits while picking up useful expressions.",
    practiceTip: "Summarize the episode's main question and 2 key viewpoints in your own words.",
  },
  {
    id: "eng-int-gram-1",
    title: "Conditionals, Modals & Professional Email Grammar",
    level: "Intermediate",
    skill: "Grammar",
    channelId: "english-with-lucy",
    channelName: "English with Lucy",
    channelUrl: "https://www.youtube.com/@EnglishwithLucy",
    youtubeSearchUrl: buildChannelTopicSearch(
      "English with Lucy",
      "grammar conditionals modal verbs"
    ),
    summary:
      "Use polite modals (would, could, might) and clean conditional clauses for internships, networking, and emails.",
    practiceTip: "Draft a concise cold outreach or follow-up email to a mentor using polite modals.",
  },
  {
    id: "eng-adv-vocab-1",
    title: "Advanced C1/C2 Vocabulary & Concise Phrasing",
    level: "Advanced",
    skill: "Vocabulary",
    channelId: "english-with-lucy",
    channelName: "English with Lucy",
    channelUrl: "https://www.youtube.com/@EnglishwithLucy",
    youtubeSearchUrl: buildChannelTopicSearch(
      "English with Lucy",
      "C1 C2 advanced vocabulary natural English"
    ),
    summary:
      "Replace repetitive basic words with precise, natural phrasing for technical presentations and leadership essays.",
    practiceTip: "Rewrite a paragraph from your resume or project README using stronger action verbs.",
  },
  {
    id: "eng-adv-pron-1",
    title: "Natural Intonation, Pacing & Executive Clarity",
    level: "Advanced",
    skill: "Pronunciation",
    channelId: "rachels-english",
    channelName: "Rachel's English",
    channelUrl: "https://www.youtube.com/@rachelsenglish",
    youtubeSearchUrl: buildChannelTopicSearch(
      "Rachel's English",
      "intonation fluency native rhythm practice"
    ),
    summary:
      "Use pitch variation, strategic pauses, and emphasis to sound composed during technical demos and behavioral rounds.",
    practiceTip: "Present a 2-minute architecture explanation aloud, pausing deliberately after key points.",
  },
  {
    id: "eng-adv-speak-1",
    title: "Persuasive Storytelling & Technical Presentation Flow",
    level: "Advanced",
    skill: "Speaking",
    channelId: "bbc-learning-english",
    channelName: "BBC Learning English",
    channelUrl: "https://www.youtube.com/@bbclearningenglish",
    youtubeSearchUrl: buildChannelTopicSearch(
      "BBC Learning English",
      "English at Work workplace communication"
    ),
    summary:
      "Communicate trade-offs, project outcomes, and disagreements respectfully in multi-disciplinary teams.",
    practiceTip: "Practice explaining a complex engineering bug and its fix to a non-technical teammate.",
  },
  {
    id: "eng-adv-list-1",
    title: "Fast-Paced Academic & Industry Listening Practice",
    level: "Advanced",
    skill: "Listening",
    channelId: "voa-learning-english",
    channelName: "VOA Learning English",
    channelUrl: "https://www.youtube.com/@VOALearningEnglish",
    youtubeSearchUrl: buildChannelTopicSearch(
      "VOA Learning English",
      "science technology report listening"
    ),
    summary:
      "Follow fast-moving science, technology, and global career broadcasts while capturing accurate technical details.",
    practiceTip: "Jot down bullet-point notes while listening without pausing, then verify accuracy.",
  },
];
