export const colleges = {
  EPCE: 'East Point College of Engineering',
  MVJCE: 'MVJ College of Engineering',
  NHCE: 'New Horizon College of Engineering',
  CMRIT: 'CMR Institute of Technology',
  BMSCE: 'BMS College of Engineering',
  RVCE: 'RV College of Engineering',
  PESU: 'PES University',
  DSCE: 'Dayananda Sagar College of Engineering',
  BIT: 'Bangalore Institute of Technology',
  MSRIT: 'MS Ramaiah Institute of Technology',
  'Sir MVIT': 'Sir M Visvesvaraya Institute of Technology',
  NMIT: 'Nitte Meenakshi Institute of Technology',
  JSSATE: 'JSS Academy of Technical Education',
  RUAS: 'Ramaiah University of Applied Sciences',
  AIT: 'Atria Institute of Technology',
  GAT: 'Global Academy of Technology',
  'AIT-B': 'Acharya Institute of Technology',
  KSSEM: 'KS School of Engineering and Management',
  CIT: 'Cambridge Institute of Technology',
  PU: 'Presidency University',
}
export const branches = ['CSE', 'ECE', 'ISE', 'MECH', 'CIVIL', 'EEE', 'AIML', 'AIDS', 'CHEM', 'BT', 'Other']
export const categories = ['Technical', 'Cultural', 'Sports', 'Literary', 'Gaming']
export const statuses = ['Pending', 'Approved', 'Waitlisted', 'Rejected']
export const art = [
  'guitar',
  'robot',
  'basketball',
  'dance',
  'mic',
  'gaming',
  'concert',
  'code',
  'cricket',
  'camera',
  'chess',
  'workshop',
  'books',
  'hardware',
  'pitch',
]
export const asIST = (date) => new Date(+date + 19800000).toISOString().slice(0, 16)
export function stateOf(event) {
  if (event.status === 'Upcoming' && event.date < asIST(new Date()).slice(0, 10)) return 'Completed'
  return event.status
}
export const points = (rank) => [0, 5, 3, 1][rank] || 0
export const isActive = (r) => r.status !== 'Rejected'
export function teamState(team, event, regs) {
  if (stateOf(event) !== 'Upcoming' || team.locked) return 'Locked'
  return regs.filter((r) => r.teamId === team.id && isActive(r)).length >= event.max ? 'Full' : 'Open'
}
