import { colleges, branches, asIST } from '../shared.js'

const lineup = [
  [
    'Sonic Bloom',
    'Cultural',
    'guitar',
    'PESU',
    'Open Air Theatre',
    12,
    '18:00',
    600,
    0,
    1,
    1,
    'An evening of live music under the stars at PES University. Student bands open the stage with original sets before the headline show. Bring a college ID. Gates open at 5 PM.',
  ],
  [
    'Robo Wars',
    'Technical',
    'robot',
    'RVCE',
    'Robotics Arena',
    3,
    '10:00',
    60,
    30000,
    2,
    3,
    'Build a battle bot and take on rival engineering crews in the arena. Bring your robot for a safety check 45 minutes before the first round.',
  ],
  [
    'Hoop League',
    'Sports',
    'basketball',
    'DSCE',
    'Outdoor Courts',
    5,
    '08:00',
    70,
    25000,
    5,
    7,
    'A five-a-side intercollegiate basketball tournament. League games lead into a knockout final. Teams should wear matching jerseys and bring water.',
  ],
  [
    'Dance Battle',
    'Cultural',
    'dance',
    'JSSATE',
    'Main Auditorium',
    7,
    '16:30',
    100,
    22000,
    1,
    1,
    'One dancer, one track, ninety seconds. The judges pick the top eight from the freestyle heats for a head-to-head dance battle.',
  ],
  [
    'E-Sports Championship',
    'Gaming',
    'gaming',
    'MVJCE',
    'Gaming Arena',
    9,
    '11:00',
    80,
    40000,
    3,
    5,
    'Put your squad to the test in a day of competitive PC gaming. Tournament PCs are provided. Bring your own headset if you prefer.',
  ],
  [
    'Debate Nationals',
    'Literary',
    'mic',
    'NHCE',
    'Seminar Hall',
    10,
    '09:30',
    48,
    10000,
    2,
    2,
    'Teams of two face a new motion each round. You will have fifteen minutes to prepare opening arguments, rebuttals and a closing statement.',
  ],
  [
    'HackFest',
    'Technical',
    'code',
    'BMSCE',
    'Main Auditorium',
    15,
    '09:00',
    120,
    50000,
    2,
    4,
    'Build a working prototype in 24 hours with help from mentors. Bring laptops and chargers. The final pitch includes a live product demonstration.',
  ],
  [
    'Photography Walk',
    'Cultural',
    'camera',
    'MSRIT',
    'Art Gallery',
    17,
    '07:00',
    35,
    12000,
    1,
    1,
    'Walk the campus at first light with the photography club. Submit a series of three images for the gallery exhibition. Phones and digital cameras are welcome.',
  ],
  [
    'Cricket Tourney',
    'Sports',
    'cricket',
    'RVCE',
    'Cricket Ground',
    18,
    '08:00',
    120,
    35000,
    11,
    15,
    'Represent your college in a ten-over tournament. The captain must submit the playing eleven at the ground before the toss.',
  ],
  [
    'Code Sprint',
    'Technical',
    'workshop',
    'CMRIT',
    'Computer Lab A',
    19,
    '14:00',
    6,
    15000,
    1,
    1,
    'A solo programming contest with six algorithmic problems in two hours. Choose C++, Java or Python. Lab computers are provided.',
  ],
  [
    'Literary Fiesta',
    'Literary',
    'books',
    'NMIT',
    'Seminar Hall',
    21,
    '15:30',
    80,
    18000,
    1,
    1,
    'Share an original poem, essay or short story on stage. Each reader has five minutes, followed by a conversation with the panel.',
  ],
  [
    'IoT Hackathon',
    'Technical',
    'hardware',
    'Sir MVIT',
    'Electronics Lab',
    22,
    '09:00',
    64,
    20000,
    2,
    4,
    'Prototype an embedded device that makes life on campus easier. Starter kits include sensors, cables and a microcontroller.',
  ],
  [
    'Machine Learning Lab',
    'Technical',
    'chess',
    'EPCE',
    'Innovation Lab',
    24,
    '10:00',
    42,
    0,
    1,
    1,
    'A hands-on introduction to machine learning. Work with a public dataset, train a model and compare predictions. Bring a laptop with Python installed.',
  ],
  [
    'Battle of the Bands',
    'Cultural',
    'concert',
    'BIT',
    'Amphitheatre',
    28,
    '17:30',
    60,
    18000,
    2,
    6,
    'Student bands play a fifteen-minute set, including at least one original song. A drum kit and amplifiers will be on stage for soundcheck.',
  ],
  [
    'Science Quiz Bowl',
    'Literary',
    'mic',
    'BMSCE',
    'Conference Hall',
    -3,
    '10:00',
    80,
    8000,
    1,
    1,
    'Three rounds of science, history and discovery, with a buzzer round to decide the winner.',
  ],
  [
    'Startup Pitch',
    'Technical',
    'pitch',
    'PESU',
    'Auditorium',
    -9,
    '11:00',
    50,
    100000,
    2,
    4,
    'Student founders pitch a business plan to the campus incubator, followed by a live product demo and questions from the jury.',
  ],
]
const names =
  'Arjun Sharma,Priya Nair,Rahul Verma,Sneha Reddy,Ananya Krishnan,Vikram Patel,Karthik Menon,Deepa Rao,Sathvik Naidu,Lakshmi Prasad,Amit Joshi,Ganesh Bhat,Shreya Das,Amrita Jain,Kabir Roy,Kritika Singh,Riya Shah,Arun Paul,Girish Naik,Diya Kapoor,Dev Kumar,Anika Ali,Kiran Babu,Nisha Gupta,Harsh Rana,Aravind S,Ved Seth,Aditi Das,Ravi Chopra,Sanjana P,Kevin Jose,Aanya Kaur,Rishi Dev,Ishaan S,Anya Bose,Karan Kohli,Arya Anand,Reva Yadav,Abhay Raj,Smita Rajan,Kavya Iyer,Ayan Rao,Varun Kumar,Maya Pillai,Zoya Khan,Vinay M,Avni Singh,Sara Mathew,Shiva Patel,Jay Lal'.split(
    ','
  )
export function seed(mode = 'portfolio') {
  const now = Date.now(),
    stamp = (d) => new Date(now + 86400000 * d)
  const db = {
    events: [],
    students: [],
    teams: [],
    regs: [],
    notes: [],
    brackets: [],
    sessions: [],
    mode,
    created: now,
  }
  if (mode === 'empty') return db
  db.events = lineup.map(
    ([name, category, art, college, venue, offset, time, capacity, prize, min, max, description], i) => ({
      id: 'e' + i,
      name,
      category,
      art,
      college,
      venue,
      date: asIST(stamp(offset)).slice(0, 10),
      time,
      capacity,
      prize,
      min,
      max,
      description,
      featured: i < 4,
      status: offset < 0 ? 'Completed' : 'Upcoming',
    })
  )
  if (mode === 'events') return db
  db.students = names.map((name, i) => ({
    id: 's' + i,
    name,
    college: Object.keys(colleges)[i % 20],
    branch: branches[i % 7],
    semester: ((i + 4) % 8) + 1,
    usn: 'FF' + (10000 + i),
    email: 'student' + (i + 1) + '@example.com',
    phone: '',
    saved: i ? [] : ['e2', 'e0'],
    read: [],
    sample: true,
  }))
  const add = (event, person, status = 'Approved', team, result) => {
    const eventId = 'e' + event,
      studentId = 's' + person
    db.regs.push({
      id: 'r' + db.regs.length,
      eventId,
      studentId,
      status,
      teamId: team,
      created: stamp(-Math.max(event > 13 ? 12 : 0, 1 + (person % 10))).toISOString(),
      result,
    })
  }
  const group = (event, name, ids, status) => {
    const id = 't' + db.teams.length
    db.teams.push({ eventId: 'e' + event, id, name, leader: 's' + ids[0] })
    ids.forEach((n) => add(event, n, status, id))
  }
  group(1, 'Ironclad', [5, 12, 17])
  group(1, 'Tech Titans', [13, 32])
  group(1, 'Circuit Breakers', [9, 16])
  group(1, 'Voltage', [15, 25])
  group(2, 'Hoop Kings', [3, 11, 18, 31, 46])
  group(2, 'Fast Break', [15, 19, 28, 21, 38])
  group(4, 'Algo Army', [6, 20, 29])
  group(4, 'Pixel Squad', [7, 22, 45], 'Pending')
  group(6, 'Byte Builders', [0, 1, 3, 22])
  group(6, 'Neural Ninjas', [2, 14, 35])
  group(6, 'Code Crusaders', [8, 39], 'Pending')
  group(11, 'Quantum Q', [11, 30])
  group(15, 'Paper Plane', [6, 2])
  group(15, 'Atlas', [4, 9])
  group(15, 'Sparrow', [1, 15])
  db.regs
    .filter((r) => r.eventId === 'e15')
    .forEach((r, i) => {
      r.result = {
        rank: Math.floor(i / 2) + 1,
        score: 96 - Math.floor(i / 2) * 5,
        remarks: 'Strong product demo.',
      }
    })
  ;[2, 4, 7, 0, 10].forEach((n, i) =>
    add(14, n, 'Approved', null, {
      rank: i + 1,
      score: 98 - 6 * i,
      remarks: 'Great work in the final round.',
    })
  )
  ;[0, 2, 3, 4, 5, 7].forEach((n) => add(9, n))
  ;[15, 41].forEach((n) => add(9, n, 'Waitlisted'))
  ;[7, 13, 18, 19, 26, 35, 37, 43, 47].forEach((n, i) => add(0, n, i > 5 ? 'Pending' : 'Approved'))
  ;[2, 3, 4, 5, 10, 11, 12, 29, 33, 40, 42, 49].forEach((n, i) =>
    add([3, 7, 10, 12][i % 4], n, i === 0 ? 'Rejected' : i > 7 ? 'Pending' : 'Approved')
  )
  db.notes = [
    {
      id: 'n1',
      title: 'Sonic Bloom registrations are open',
      message: 'Reserve your spot at the Open Air Theatre. Bring your college ID for entry.',
      type: 'Info',
      created: stamp(-1).toISOString(),
    },
    {
      id: 'n2',
      title: 'Science Quiz Bowl results',
      message:
        'The final scores are on the leaderboard. Congratulations to everyone who made it to the buzzer round!',
      type: 'Success',
      created: stamp(-2).toISOString(),
    },
  ]
  return db
}
