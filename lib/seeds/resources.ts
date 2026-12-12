import type {
  LanguagePreference,
  ResourceCategory,
  SeedResource,
  SkillLevel,
} from '@/lib/types';

export const SEED_RESOURCES: SeedResource[] = [
  // Programming
  {
    id: 'seed-prog-hackerrank-java',
    name: 'HackerRank Java',
    url: 'https://www.hackerrank.com/domains/java',
    category: 'programming',
    level: 'beginner',
    access: 'free',
    description: 'Core Java syntax, OOP, collections, and structured practice tracks.',
  },
  {
    id: 'seed-prog-codingbat-java',
    name: 'CodingBat Java',
    url: 'https://codingbat.com/java',
    category: 'programming',
    level: 'beginner',
    access: 'free',
    description: 'Short instant-feedback Java drills for logic, strings, arrays, and recursion.',
  },
  {
    id: 'seed-prog-hackerrank-python',
    name: 'HackerRank Python',
    url: 'https://www.hackerrank.com/domains/python',
    category: 'programming',
    level: 'beginner',
    access: 'free',
    description: 'Python fundamentals, data types, comprehensions, and problem solving.',
  },
  {
    id: 'seed-prog-leetcode',
    name: 'LeetCode',
    url: 'https://leetcode.com/problemset/',
    category: 'programming',
    level: 'mixed',
    access: 'limited-free',
    description: 'Data structures and algorithm problems; free problemset with optional paid tier.',
  },
  {
    id: 'seed-prog-codechef',
    name: 'CodeChef',
    url: 'https://www.codechef.com/practice',
    category: 'programming',
    level: 'mixed',
    access: 'limited-free',
    description: 'Rating-based competitive and DSA practice paths.',
  },
  {
    id: 'seed-prog-gfg',
    name: 'GeeksforGeeks',
    url: 'https://www.geeksforgeeks.org/explore',
    category: 'programming',
    level: 'mixed',
    access: 'limited-free',
    description: 'Topic-tagged DSA exercises and foundational programming articles.',
  },
  // Mathematics
  {
    id: 'seed-math-khan',
    name: 'Khan Academy Mathematics',
    url: 'https://www.khanacademy.org/math',
    category: 'mathematics',
    level: 'beginner',
    access: 'free',
    description: 'Algebra, trigonometry, calculus, matrices, and probability walkthroughs.',
  },
  {
    id: 'seed-math-pauls',
    name: "Paul's Online Math Notes",
    url: 'https://tutorial.math.lamar.edu/',
    category: 'mathematics',
    level: 'intermediate',
    access: 'free',
    description: 'Clear college algebra, calculus I-III, and differential equations worked examples.',
  },
  {
    id: 'seed-math-euler',
    name: 'Project Euler',
    url: 'https://projecteuler.net/archives',
    category: 'mathematics',
    level: 'mixed',
    access: 'free',
    description: 'Mathematical and computational thinking challenges.',
  },
  {
    id: 'seed-math-mit',
    name: 'MIT Mathematics',
    url: 'https://ocw.mit.edu/search/?d=Mathematics',
    category: 'mathematics',
    level: 'advanced',
    access: 'free',
    description: 'MIT OpenCourseWare lectures, problem sets, and exams.',
  },
  {
    id: 'seed-math-gate',
    name: 'GATE question papers',
    url: 'https://gate2026.iitg.ac.in/download.html',
    category: 'mathematics',
    level: 'advanced',
    access: 'free',
    description: 'Official GATE previous papers including engineering mathematics.',
  },
  // Communication
  {
    id: 'seed-comm-british-council',
    name: 'British Council Speaking',
    url: 'https://learnenglish.britishcouncil.org/free-resources/speaking',
    category: 'communication',
    level: 'beginner',
    access: 'free',
    description: 'Structured speaking confidence and pronunciation exercises.',
  },
  {
    id: 'seed-comm-ielts-idp',
    name: 'IELTS Speaking Practice',
    url: 'https://ieltsidpindia.com/prepare/ielts-speaking-test/practice-tests',
    category: 'communication',
    level: 'intermediate',
    access: 'free',
    description: 'Timed cue-card and interview style speaking prompts.',
  },
  {
    id: 'seed-comm-youglish',
    name: 'YouGlish',
    url: 'https://youglish.com/',
    category: 'communication',
    level: 'mixed',
    access: 'limited-free',
    description: 'Real-world pronunciation and phrasing examples in context.',
  },
  {
    id: 'seed-comm-ted',
    name: 'TED Talks',
    url: 'https://www.ted.com/talks',
    category: 'communication',
    level: 'mixed',
    access: 'free',
    description: 'Study talk pacing, storytelling hooks, and concise technical explanations.',
  },
  // Computation Structures
  {
    id: 'seed-comp-mit-cs',
    name: 'MIT Computation Structures',
    url: 'https://computation-structures.github.io/course/',
    category: 'computation',
    level: 'intermediate',
    access: 'free',
    description: 'Digital logic, CMOS, ISAs, pipelining, caches, and operating systems.',
  },
  {
    id: 'seed-comp-6004',
    name: 'MIT 6.004 Tutorial Problems',
    url: 'https://ocw.mit.edu/courses/6-004-computation-structures-spring-2009/pages/tutorial-problems/',
    category: 'computation',
    level: 'intermediate',
    access: 'free',
    description: 'Canonical computation structures tutorial problem sets with solutions.',
  },
  {
    id: 'seed-comp-nand2tetris',
    name: 'Nand2Tetris',
    url: 'https://www.nand2tetris.org/course',
    category: 'computation',
    level: 'beginner',
    access: 'free',
    description: 'Build a modern computer system from first principles starting from NAND gates.',
  },
  {
    id: 'seed-comp-gateoverflow',
    name: 'GATE Overflow',
    url: 'https://gateoverflow.in/',
    category: 'computation',
    level: 'advanced',
    access: 'free',
    description: 'Community-reviewed digital logic and computer organization problems.',
  },
  {
    id: 'seed-comp-hdlbits',
    name: 'HDLBits',
    url: 'https://hdlbits.01xz.net/wiki/Problem_sets',
    category: 'computation',
    level: 'intermediate',
    access: 'free',
    description: 'Interactive Verilog hardware design and sequential circuit exercises.',
  },
  {
    id: 'seed-comp-circuitverse',
    name: 'CircuitVerse Simulator',
    url: 'https://circuitverse.org/simulator',
    category: 'computation',
    level: 'beginner',
    access: 'free',
    description: 'Browser-based digital logic simulator for testing real circuits.',
  },
  // Software Development
  {
    id: 'seed-dev-odin',
    name: 'The Odin Project',
    url: 'https://www.theodinproject.com/',
    category: 'development',
    level: 'beginner',
    access: 'free',
    description: 'Full-stack project curriculum emphasizing real developer tooling.',
  },
  {
    id: 'seed-dev-frontendmentor',
    name: 'Frontend Mentor',
    url: 'https://www.frontendmentor.io/challenges',
    category: 'development',
    level: 'mixed',
    access: 'limited-free',
    description: 'Real-world UI specifications to build responsive user-facing apps.',
  },
  {
    id: 'seed-dev-roadmap',
    name: 'Roadmap.sh Projects',
    url: 'https://roadmap.sh/projects',
    category: 'development',
    level: 'mixed',
    access: 'free',
    description: 'Practical backend, frontend, and CLI project ideas.',
  },
  {
    id: 'seed-dev-github-skills',
    name: 'GitHub Skills',
    url: 'https://skills.github.com/',
    category: 'development',
    level: 'beginner',
    access: 'free',
    description: 'Hands-on interactive Git and GitHub workflow repositories.',
  },
  {
    id: 'seed-dev-mdn',
    name: 'MDN Learn',
    url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development',
    category: 'development',
    level: 'beginner',
    access: 'free',
    description: 'Authoritative web standards and accessibility curriculum.',
  },
  {
    id: 'seed-dev-cs50',
    name: 'Harvard CS50',
    url: 'https://cs50.harvard.edu/x/',
    category: 'development',
    level: 'beginner',
    access: 'free',
    description: 'Foundational computer science and software engineering problem sets.',
  },
  // FCC
  {
    id: 'seed-fcc-learn',
    name: 'freeCodeCamp',
    url: 'https://www.freecodecamp.org/learn',
    category: 'fcc',
    level: 'beginner',
    access: 'free',
    description: 'Self-paced interactive web, JavaScript, Python, and relational database lessons.',
  },
  // Quant
  {
    id: 'seed-quant-indiabix',
    name: 'IndiaBIX Quant',
    url: 'https://www.indiabix.com/aptitude/questions-and-answers/',
    category: 'quant',
    level: 'beginner',
    access: 'free',
    description: 'Topic-wise quantitative aptitude drills with step-by-step explanations.',
  },
  {
    id: 'seed-quant-2iim',
    name: '2IIM CAT Topic-wise Questions',
    url: 'https://online.2iim.com/previous-year-cat-question-by-topic-wise/',
    category: 'quant',
    level: 'intermediate',
    access: 'free',
    description: 'Previous CAT quantitative questions categorized by arithmetic, algebra, and geometry.',
  },
  {
    id: 'seed-quant-cracku',
    name: 'Cracku CAT Questions',
    url: 'https://cracku.in/cat-questions/',
    category: 'quant',
    level: 'intermediate',
    access: 'limited-free',
    description: 'Curated CAT quant problem archive with free daily and topic sets.',
  },
  {
    id: 'seed-quant-gate',
    name: 'GATE Question Papers',
    url: 'https://gate2026.iitg.ac.in/download.html',
    category: 'quant',
    level: 'advanced',
    access: 'free',
    description: 'Official GATE general aptitude sections from past papers.',
  },
  // VARC
  {
    id: 'seed-varc-indiabix',
    name: 'IndiaBIX Verbal Ability',
    url: 'https://www.indiabix.com/verbal-ability/',
    category: 'varc',
    level: 'beginner',
    access: 'free',
    description: 'Grammar, sentence correction, idioms, and verbal reasoning drills.',
  },
  {
    id: 'seed-varc-2iim',
    name: '2IIM CAT Papers',
    url: 'https://online.2iim.com/CAT-question-paper/',
    category: 'varc',
    level: 'intermediate',
    access: 'free',
    description: 'Actual reading comprehension passages and para-jumbles from CAT.',
  },
  {
    id: 'seed-varc-ielts',
    name: 'IELTS Sample Questions',
    url: 'https://ielts.org/take-a-test/preparation-resources/sample-test-questions',
    category: 'varc',
    level: 'intermediate',
    access: 'free',
    description: 'Academic reading comprehension and critical inference sample tasks.',
  },
  {
    id: 'seed-varc-aeon',
    name: 'Aeon Essays',
    url: 'https://aeon.co/essays',
    category: 'varc',
    level: 'advanced',
    access: 'free',
    description: 'Long-form analytical essays to build dense reading stamina.',
  },
  {
    id: 'seed-varc-bbc',
    name: 'BBC Learning English',
    url: 'https://www.bbc.co.uk/learningenglish',
    category: 'varc',
    level: 'beginner',
    access: 'free',
    description: 'Vocabulary, grammar precision, and short comprehension lessons.',
  },
  // LRDI
  {
    id: 'seed-lrdi-indiabix-lr',
    name: 'IndiaBIX Logical Reasoning',
    url: 'https://www.indiabix.com/logical-reasoning/questions-and-answers/',
    category: 'lrdi',
    level: 'beginner',
    access: 'free',
    description: 'Arrangements, syllogisms, series, and deductive logic drills.',
  },
  {
    id: 'seed-lrdi-indiabix-di',
    name: 'IndiaBIX Data Interpretation',
    url: 'https://www.indiabix.com/data-interpretation/questions-and-answers/',
    category: 'lrdi',
    level: 'beginner',
    access: 'free',
    description: 'Tables, bar charts, line graphs, and pie chart caselets.',
  },
  {
    id: 'seed-lrdi-2iim',
    name: '2IIM CAT Papers',
    url: 'https://online.2iim.com/CAT-question-paper/',
    category: 'lrdi',
    level: 'intermediate',
    access: 'free',
    description: 'Multi-constraint LRDI caselets from official CAT papers.',
  },
  {
    id: 'seed-lrdi-cracku',
    name: 'Cracku CAT Sectional Tests',
    url: 'https://cracku.in/cat-previous-sectional-tests',
    category: 'lrdi',
    level: 'advanced',
    access: 'limited-free',
    description: 'Timed previous-year sectional sets with free access samples.',
  },
  // Exam Sources
  {
    id: 'seed-exam-mat',
    name: 'AIMA MAT',
    url: 'https://mat.aima.in/',
    category: 'exam_sources',
    level: 'intermediate',
    access: 'free',
    description: 'Official Management Aptitude Test information and practice overview.',
  },
  {
    id: 'seed-exam-cat',
    name: 'CAT previous papers',
    url: 'https://online.2iim.com/CAT-question-paper/',
    category: 'exam_sources',
    level: 'intermediate',
    access: 'free',
    description: 'Official past CAT papers archive for Quant, VARC, and LRDI.',
  },
  {
    id: 'seed-exam-gate',
    name: 'GATE previous papers',
    url: 'https://gate2026.iitg.ac.in/download.html',
    category: 'exam_sources',
    level: 'advanced',
    access: 'free',
    description: 'Official GATE past papers for CS, Math, and General Aptitude.',
  },
  {
    id: 'seed-exam-ielts',
    name: 'IELTS practice',
    url: 'https://ielts.org/take-a-test/preparation-resources/sample-test-questions',
    category: 'exam_sources',
    level: 'intermediate',
    access: 'free',
    description: 'Official IELTS sample reading, writing, listening, and speaking tasks.',
  },
];

export const CATEGORY_LABELS: Record<ResourceCategory, string> = {
  programming: 'Programming',
  mathematics: 'Mathematics',
  communication: 'Communication',
  computation: 'Computation Structures',
  development: 'Software Development',
  fcc: 'freeCodeCamp',
  quant: 'Quantitative Aptitude',
  varc: 'VARC',
  lrdi: 'LRDI',
  exam_sources: 'Exam Sources',
};

export interface OriginalPrompt {
  question: string;
  answer: string;
}

const TOPIC_ROTATIONS: Record<
  Exclude<ResourceCategory, 'exam_sources'>,
  Array<{ topic: string; focus: string; prompt?: OriginalPrompt }>
> = {
  programming: [
    {
      topic: 'Java / Python Basics & Loops',
      focus: 'Write 2 small input-output programs checking edge cases (empty array, negative numbers).',
      prompt: {
        question: 'Original drill: Given an array of integers, return the second largest distinct integer or null if fewer than 2 distinct values exist.',
        answer: 'Track `max1` and `max2` in O(n) single pass; ignore values equal to `max1` before updating `max2`.',
      },
    },
    {
      topic: 'Strings & Hashing',
      focus: 'Implement 2 string or frequency-map solutions without built-in shortcuts first.',
      prompt: {
        question: 'Original drill: Check whether two ASCII strings are anagrams in O(n) time.',
        answer: 'Use a fixed 26-bucket (or 128-bucket) integer frequency delta array; increment for s1, decrement for s2, verify all zeros.',
      },
    },
    {
      topic: 'Two Pointers & Sliding Window',
      focus: 'Solve 2 array/subarray problems and verify O(n) time complexity.',
      prompt: {
        question: 'Original drill: Find the smallest subarray length with sum >= target for positive integers.',
        answer: 'Expand right pointer to add, shrink left pointer while sum >= target updating min length in O(n).',
      },
    },
    {
      topic: 'Recursion & Trees/Graphs',
      focus: 'Write 2 recursive or iterative traversal programs and trace stack depth.',
      prompt: {
        question: 'Original drill: Compute max depth of a binary tree iteratively using BFS.',
        answer: 'Maintain a queue; process `levelSize = queue.length` nodes per level and increment depth once per level.',
      },
    },
  ],
  mathematics: [
    {
      topic: 'Algebra & Inequalities',
      focus: 'Solve 2 algebraic equation or inequality proofs step by step.',
      prompt: {
        question: 'Original drill: For positive real x, what is the minimum value of x + 9/x?',
        answer: 'By AM-GM, (x + 9/x)/2 >= sqrt(9) = 3, so minimum is 6 at x = 3.',
      },
    },
    {
      topic: 'Trigonometry',
      focus: 'Solve 2 trigonometric identity or equation problems without a calculator.',
      prompt: {
        question: 'Original drill: Simplify sin(2x) / (1 + cos(2x)).',
        answer: '2 sin(x)cos(x) / (2 cos^2(x)) = tan(x) where cos(x) != 0.',
      },
    },
    {
      topic: 'Calculus (Derivatives & Integrals)',
      focus: 'Solve 2 optimization or definite integral problems.',
      prompt: {
        question: 'Original drill: Evaluate the definite integral of x * e^(x^2) from 0 to 1.',
        answer: 'Substitute u = x^2 (du = 2x dx): (1/2)[e^1 - e^0] = (e - 1)/2.',
      },
    },
    {
      topic: 'Matrices & Linear Algebra',
      focus: 'Solve 2 determinant, rank, or eigenvalue problems.',
      prompt: {
        question: 'Original drill: Find the eigenvalues of [[4, 1], [0, 7]].',
        answer: 'Upper triangular matrix: eigenvalues equal diagonal entries, 4 and 7.',
      },
    },
    {
      topic: 'Probability',
      focus: 'Solve 2 conditional probability or Bayes theorem problems.',
      prompt: {
        question: 'Original drill: Two fair dice are rolled. Given the sum is 8, what is the probability both dice show even numbers?',
        answer: 'Sum=8 outcomes: (2,6),(3,5),(4,4),(5,3),(6,2) -> 5 outcomes; even pairs: (2,6),(4,4),(6,2) -> 3/5.',
      },
    },
    {
      topic: 'Discrete Mathematics',
      focus: 'Solve 2 combinatorics, recurrence, or graph theory problems.',
      prompt: {
        question: 'Original drill: How many edges does a simple connected tree with 15 vertices have?',
        answer: 'Every tree on n vertices has exactly n - 1 = 14 edges.',
      },
    },
  ],
  computation: [
    {
      topic: 'Binary & Number Representations',
      focus: 'Solve 2 two-complement / IEEE-754 problems and inspect bit-level behavior in code or simulator.',
      prompt: {
        question: 'Original drill: Represent -18 in 8-bit two-complement binary.',
        answer: '+18 = 00010010; invert = 11101101; add 1 = 11101110.',
      },
    },
    {
      topic: 'Logic Gates & Boolean Algebra',
      focus: 'Minimize 2 boolean expressions (K-map) and build one gate network in CircuitVerse.',
    },
    {
      topic: 'Combinational & Sequential Circuits',
      focus: 'Solve 2 MUX/adder or flip-flop timing problems and test a latch/counter in simulator.',
    },
    {
      topic: 'Registers & Datapath',
      focus: 'Trace 2 register-transfer problems and examine an ALU/register block in Nand2Tetris or HDLBits.',
    },
    {
      topic: 'CPU & Pipelining',
      focus: 'Solve 2 pipeline hazard / CPI problems and trace instruction stages.',
    },
    {
      topic: 'Memory & Caches',
      focus: 'Solve 2 cache-mapping / hit-rate problems and inspect how memory hierarchy maps addresses.',
      prompt: {
        question: 'Original drill: A 16 KB direct-mapped cache uses 64-byte blocks with 32-bit addresses. How many index bits?',
        answer: 'Blocks = 16384 / 64 = 256 = 2^8 -> 8 index bits (6 offset bits, 18 tag bits).',
      },
    },
  ],
  communication: [
    {
      topic: 'Structured Explanation',
      focus: 'Outline Problem -> Approach -> Result in 3 bullets before recording your video.',
    },
    {
      topic: 'Clarity & Pacing',
      focus: 'Record a clean 90-second talk eliminating filler pauses and post for review.',
    },
  ],
  development: [
    {
      topic: 'Ship User-Facing Increment',
      focus: 'Build and verify one concrete milestone (UI state, validation, API route, or test) for real users.',
    },
    {
      topic: 'Refactor & Edge-Case Hardening',
      focus: 'Improve error handling, responsiveness, or accessibility on an active project.',
    },
  ],
  fcc: [
    {
      topic: 'Planned Curriculum Step',
      focus: 'Complete your next scheduled freeCodeCamp lesson or certification project step.',
    },
  ],
  quant: [
    {
      topic: 'Arithmetic (Percentages, Ratio, Time & Work)',
      focus: 'Solve 4 timed arithmetic problems and log accuracy.',
      prompt: {
        question: 'Original drill: A price increases by 25% and is then discounted by 20%. Net percentage change?',
        answer: '1.25 * 0.80 = 1.00 -> 0% net change.',
      },
    },
    {
      topic: 'Algebra (Quadratics & Progressions)',
      focus: 'Solve 4 algebra questions focusing on clean substitution.',
    },
    {
      topic: 'Geometry & Mensuration',
      focus: 'Solve 4 triangle, circle, or coordinate geometry questions.',
    },
    {
      topic: 'Probability & Permutations',
      focus: 'Solve 4 counting and probability aptitude questions.',
    },
  ],
  varc: [
    {
      topic: 'Grammar & Sentence Correction',
      focus: 'Solve 3 grammar, modifier, or parallel-structure questions.',
      prompt: {
        question: 'Original drill: Identify the error in "Neither the team lead nor the engineers was notified."',
        answer: 'With neither/nor, verb agrees with the nearer subject ("engineers" plural) -> "were notified".',
      },
    },
    {
      topic: 'Reading Comprehension',
      focus: 'Read one dense passage and answer 3 inference/main-idea questions.',
    },
    {
      topic: 'Verbal Reasoning & Para-jumbles',
      focus: 'Solve 3 para-summary or sentence-ordering questions.',
    },
  ],
  lrdi: [
    {
      topic: 'Linear & Circular Arrangements',
      focus: 'Solve 3 arrangement constraint questions.',
    },
    {
      topic: 'Data Tables & Caselets',
      focus: 'Solve 3 table-based ratio and growth questions.',
    },
    {
      topic: 'Graphs & Multi-Chart Analysis',
      focus: 'Solve 3 bar/line/pie chart interpretation questions.',
    },
  ],
};

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export interface DailyRecommendation {
  category: Exclude<ResourceCategory, 'exam_sources'>;
  topic: string;
  instruction: string;
  resource: SeedResource;
  prompt?: OriginalPrompt;
}

export function getDailyRecommendation(params: {
  category: Exclude<ResourceCategory, 'exam_sources'>;
  localDate: string;
  difficulty: SkillLevel;
  language: LanguagePreference;
  refreshOffset?: number;
}): DailyRecommendation {
  const { category, localDate, difficulty, language, refreshOffset = 0 } = params;
  const topics = TOPIC_ROTATIONS[category];
  const dayHash = hashSeed(`${localDate}:${category}`);
  const topicIndex = (dayHash + refreshOffset) % topics.length;
  const chosenTopic = topics[topicIndex];

  const categoryResources = SEED_RESOURCES.filter((r) => r.category === category);
  let filtered = categoryResources.filter(
    (r) => r.level === difficulty || r.level === 'mixed'
  );

  if (category === 'programming') {
    const langMatches = filtered.filter((r) => {
      if (language === 'both') return true;
      const lower = r.name.toLowerCase();
      if (lower.includes('java') && language !== 'java') return false;
      if (lower.includes('python') && language !== 'python') return false;
      return true;
    });
    if (langMatches.length > 0) filtered = langMatches;
  }

  const pool = filtered.length > 0 ? filtered : categoryResources;
  const resource = pool[(dayHash + refreshOffset) % pool.length];

  return {
    category,
    topic: chosenTopic.topic,
    instruction: chosenTopic.focus,
    resource,
    prompt: chosenTopic.prompt,
  };
}
