// BrainBlitz — Question Bank
// 30 questions across 3 categories, tagged by difficulty

export const QUESTIONS = {
  technology: [
    {
      id: 't1',
      question: "What does 'HTTP' stand for?",
      answers: ["HyperText Transfer Protocol", "High Tech Transfer Program", "HyperText Transmission Process", "Hosted Text Transfer Protocol"],
      correct: 0, points: 100, difficulty: 'easy'
    },
    {
      id: 't2',
      question: "Which language runs natively in all web browsers?",
      answers: ["Python", "Java", "JavaScript", "Ruby"],
      correct: 2, points: 100, difficulty: 'easy'
    },
    {
      id: 't3',
      question: "What does 'CPU' stand for?",
      answers: ["Central Programming Unit", "Central Processing Unit", "Computer Processing Utility", "Core Processing Unit"],
      correct: 1, points: 100, difficulty: 'easy'
    },
    {
      id: 't4',
      question: "Which data structure follows LIFO order?",
      answers: ["Queue", "Linked List", "Stack", "Heap"],
      correct: 2, points: 150, difficulty: 'medium'
    },
    {
      id: 't5',
      question: "What is the time complexity of binary search?",
      answers: ["O(n)", "O(n²)", "O(log n)", "O(1)"],
      correct: 2, points: 150, difficulty: 'medium'
    },
    {
      id: 't6',
      question: "What does 'DNS' stand for?",
      answers: ["Dynamic Network System", "Domain Name System", "Data Network Service", "Distributed Node Structure"],
      correct: 1, points: 100, difficulty: 'easy'
    },
    {
      id: 't7',
      question: "Which protocol is used to securely send emails?",
      answers: ["FTP", "HTTP", "SMTP", "SSH"],
      correct: 2, points: 100, difficulty: 'easy'
    },
    {
      id: 't8',
      question: "What year was the first iPhone released?",
      answers: ["2005", "2006", "2007", "2008"],
      correct: 2, points: 100, difficulty: 'easy'
    },
    {
      id: 't9',
      question: "What does 'RAM' stand for?",
      answers: ["Random Access Memory", "Read-Access Module", "Runtime Application Memory", "Rapid Access Module"],
      correct: 0, points: 100, difficulty: 'easy'
    },
    {
      id: 't10',
      question: "In React, what hook manages local component state?",
      answers: ["useEffect", "useContext", "useState", "useReducer"],
      correct: 2, points: 150, difficulty: 'medium'
    }
  ],

  science: [
    {
      id: 's1',
      question: "What is the chemical symbol for gold?",
      answers: ["Go", "Gd", "Au", "Ag"],
      correct: 2, points: 100, difficulty: 'easy'
    },
    {
      id: 's2',
      question: "How many bones are in the adult human body?",
      answers: ["196", "206", "216", "226"],
      correct: 1, points: 150, difficulty: 'medium'
    },
    {
      id: 's3',
      question: "Approximately how fast does light travel in a vacuum?",
      answers: ["300,000 km/s", "150,000 km/s", "450,000 km/s", "1,080,000 km/s"],
      correct: 0, points: 100, difficulty: 'easy'
    },
    {
      id: 's4',
      question: "Which planet currently has the most known moons?",
      answers: ["Jupiter", "Saturn", "Uranus", "Neptune"],
      correct: 1, points: 150, difficulty: 'medium'
    },
    {
      id: 's5',
      question: "What is the atomic number of Carbon?",
      answers: ["4", "6", "8", "12"],
      correct: 1, points: 100, difficulty: 'easy'
    },
    {
      id: 's6',
      question: "DNA stands for:",
      answers: ["Deoxyribonucleic Acid", "Dinitrogen Acid", "Dynamic Neural Arrangement", "Double Nucleic Acid"],
      correct: 0, points: 100, difficulty: 'easy'
    },
    {
      id: 's7',
      question: "What organelle is known as the powerhouse of the cell?",
      answers: ["Nucleus", "Ribosome", "Mitochondria", "Golgi apparatus"],
      correct: 2, points: 100, difficulty: 'easy'
    },
    {
      id: 's8',
      question: "Which gas makes up approximately 78% of Earth's atmosphere?",
      answers: ["Oxygen", "Carbon Dioxide", "Nitrogen", "Argon"],
      correct: 2, points: 100, difficulty: 'easy'
    },
    {
      id: 's9',
      question: "What is the hardest natural substance on Earth?",
      answers: ["Quartz", "Titanium", "Diamond", "Graphene"],
      correct: 2, points: 100, difficulty: 'easy'
    },
    {
      id: 's10',
      question: "What is the pH of pure water at 25°C?",
      answers: ["6", "7", "8", "9"],
      correct: 1, points: 150, difficulty: 'medium'
    }
  ],

  history: [
    {
      id: 'h1',
      question: "In what year did World War II end?",
      answers: ["1943", "1944", "1945", "1946"],
      correct: 2, points: 100, difficulty: 'easy'
    },
    {
      id: 'h2',
      question: "Who was the first person to walk on the Moon?",
      answers: ["Buzz Aldrin", "Yuri Gagarin", "Neil Armstrong", "John Glenn"],
      correct: 2, points: 100, difficulty: 'easy'
    },
    {
      id: 'h3',
      question: "The Berlin Wall fell in which year?",
      answers: ["1987", "1988", "1989", "1991"],
      correct: 2, points: 150, difficulty: 'medium'
    },
    {
      id: 'h4',
      question: "Which ancient wonder of the world still stands today?",
      answers: ["Hanging Gardens of Babylon", "Colossus of Rhodes", "Great Pyramid of Giza", "Lighthouse of Alexandria"],
      correct: 2, points: 100, difficulty: 'easy'
    },
    {
      id: 'h5',
      question: "Who wrote 'The Art of War'?",
      answers: ["Confucius", "Sun Tzu", "Lao Tzu", "Genghis Khan"],
      correct: 1, points: 100, difficulty: 'easy'
    },
    {
      id: 'h6',
      question: "The French Revolution began in which year?",
      answers: ["1776", "1783", "1789", "1799"],
      correct: 2, points: 150, difficulty: 'medium'
    },
    {
      id: 'h7',
      question: "Which empire had the largest land area in history?",
      answers: ["Roman Empire", "British Empire", "Mongol Empire", "Ottoman Empire"],
      correct: 2, points: 150, difficulty: 'medium'
    },
    {
      id: 'h8',
      question: "In what year did the Titanic sink?",
      answers: ["1910", "1911", "1912", "1913"],
      correct: 2, points: 100, difficulty: 'easy'
    },
    {
      id: 'h9',
      question: "Who invented the printing press around 1440?",
      answers: ["Leonardo da Vinci", "Johannes Gutenberg", "Isaac Newton", "Galileo Galilei"],
      correct: 1, points: 100, difficulty: 'easy'
    },
    {
      id: 'h10',
      question: "The Cold War was primarily a stand-off between:",
      answers: ["USA & China", "USA & Germany", "USA & USSR", "UK & USSR"],
      correct: 2, points: 100, difficulty: 'easy'
    }
  ]
};

// Flat list of all questions
export const ALL_QUESTIONS = [
  ...QUESTIONS.technology,
  ...QUESTIONS.science,
  ...QUESTIONS.history
];

// Get questions by category
export function getQuestions(category, count = 10) {
  let pool;
  if (category === 'mixed') {
    pool = shuffle([...ALL_QUESTIONS]);
  } else {
    pool = shuffle([...(QUESTIONS[category] || ALL_QUESTIONS)]);
  }
  return pool.slice(0, count);
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
