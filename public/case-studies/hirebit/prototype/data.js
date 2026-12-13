/* Hirebit sample data. All names and companies are fictional.
   Anchors follow the PRD section 10. Every count on screen is derived from this file + state. */
window.HB = (() => {
  const now = { label: 'Mon, 14 Dec', time: '9:30 am', city: 'Pune', lastLook: 'Friday 6:10 pm' };

  const people = {
    meera: { id: 'meera', name: 'Meera Iyer', first: 'Meera', title: 'Head of Delivery', initials: 'MI', hue: 24 },
    priya: { id: 'priya', name: 'Priya Nair', first: 'Priya', title: 'Senior recruiter', initials: 'PN', hue: 340 },
    rahul: { id: 'rahul', name: 'Rahul Deshmukh', first: 'Rahul', title: 'Recruiter', initials: 'RD', hue: 210 },
    neha: { id: 'neha', name: 'Neha Kulkarni', first: 'Neha', title: 'Recruiter', initials: 'NK', hue: 150 },
  };

  const clients = {
    acme: { id: 'acme', name: 'Acme Fintech', contact: 'Anil Verma', contactRole: 'Talent lead' },
    zeta: { id: 'zeta', name: 'Zeta Logistics', contact: 'Ritu Malhotra', contactRole: 'HR manager' },
    nova: { id: 'nova', name: 'Nova Retail', contact: 'Kunal Shah', contactRole: 'People partner' },
    orbit: { id: 'orbit', name: 'Orbit Systems', contact: 'Divya Menon', contactRole: 'Hiring manager' },
    kestrel: { id: 'kestrel', name: 'Kestrel Labs', contact: 'Sahil Arora', contactRole: 'Founder' },
  };

  // funnel: [sourced, screened, submitted, interviewing, offered, joined]
  const roles = [
    { id: 'java', title: 'Java Developer', client: 'acme', owner: 'priya', openings: 3, deadline: '5 Dec', fee: 4.2, funnel: [430, 43, 4, 3, 0, 0], status: 'slipping' },
    { id: 'ba', title: 'Business Analyst', client: 'acme', owner: 'priya', openings: 1, deadline: '22 Dec', fee: 2.8, funnel: [96, 14, 2, 1, 0, 0], status: 'ok' },
    { id: 'dataeng', title: 'Data Engineer', client: 'acme', owner: 'priya', openings: 1, deadline: '30 Dec', fee: 3.4, funnel: [140, 18, 3, 2, 0, 0], status: 'ok' },
    { id: 'engmgr', title: 'Engineering Manager', client: 'acme', owner: 'meera', openings: 1, deadline: '15 Jan', fee: 6.5, funnel: [38, 9, 2, 1, 0, 0], status: 'ok' },
    { id: 'devops', title: 'DevOps Engineer', client: 'orbit', owner: 'priya', openings: 1, deadline: 'Filled', fee: 3.6, funnel: [210, 22, 5, 2, 1, 0], status: 'risk' },
    { id: 'dataan', title: 'Data Analyst', client: 'orbit', owner: 'neha', openings: 1, deadline: '24 Dec', fee: 2.2, funnel: [12, 0, 0, 0, 0, 0], status: 'nopipe' },
    { id: 'python', title: 'Python Developer', client: 'orbit', owner: 'rahul', openings: 1, deadline: 'Filled', fee: 3.1, funnel: [180, 20, 4, 2, 1, 0], status: 'ok' },
    { id: 'headsales', title: 'Head of Sales', client: 'orbit', owner: 'meera', openings: 1, deadline: '20 Jan', fee: 7.2, funnel: [24, 6, 1, 0, 0, 0], status: 'ok' },
    { id: 'panalyst', title: 'Product Analyst', client: 'nova', owner: 'priya', openings: 1, deadline: '8 Jan', fee: 2.6, funnel: [118, 0, 0, 0, 0, 0], status: 'ok' },
    { id: 'ux', title: 'UX Designer', client: 'nova', owner: 'neha', openings: 1, deadline: '28 Dec', fee: 2.5, funnel: [164, 16, 3, 1, 0, 0], status: 'ok' },
    { id: 'salesmgr', title: 'Sales Manager', client: 'nova', owner: 'neha', openings: 2, deadline: '12 Jan', fee: 2.9, funnel: [88, 10, 1, 0, 0, 0], status: 'ok' },
    { id: 'content', title: 'Content Writer', client: 'nova', owner: 'neha', openings: 1, deadline: '5 Jan', fee: 1.2, funnel: [72, 11, 2, 1, 0, 0], status: 'ok' },
    { id: 'frontend', title: 'Frontend Developer', client: 'zeta', owner: 'priya', openings: 1, deadline: '23 Dec', fee: 3.0, funnel: [205, 19, 3, 2, 0, 0], status: 'ok' },
    { id: 'accountant', title: 'Accountant', client: 'zeta', owner: 'neha', openings: 1, deadline: 'Filled', fee: 1.4, funnel: [60, 8, 3, 1, 1, 0], status: 'ok' },
    { id: 'backend', title: 'Backend Developer', client: 'zeta', owner: 'rahul', openings: 1, deadline: '15 Jan', fee: 3.8, funnel: [9, 0, 0, 0, 0, 0], status: 'new' },
    { id: 'opsexec', title: 'Operations Executive', client: 'zeta', owner: 'rahul', openings: 2, deadline: '31 Dec', fee: 1.1, funnel: [124, 15, 4, 2, 0, 0], status: 'ok' },
    { id: 'qa', title: 'QA Engineer', client: 'kestrel', owner: 'priya', openings: 1, deadline: 'Filled', fee: 2.4, funnel: [150, 17, 4, 2, 1, 0], status: 'ok' },
    { id: 'android', title: 'Android Developer', client: 'kestrel', owner: 'priya', openings: 1, deadline: '6 Jan', fee: 3.2, funnel: [176, 21, 3, 1, 0, 0], status: 'ok' },
    { id: 'csl', title: 'Customer Success Lead', client: 'kestrel', owner: 'neha', openings: 1, deadline: '29 Dec', fee: 2.1, funnel: [70, 9, 2, 1, 0, 0], status: 'ok' },
    { id: 'sre', title: 'Site Reliability Engineer', client: 'kestrel', owner: 'rahul', openings: 1, deadline: '18 Jan', fee: 3.9, funnel: [64, 8, 1, 0, 0, 0], status: 'ok' },
  ];

  const mustHaves = ['Java 8 or later', 'Spring Boot', 'Microservices', 'SQL', '3 to 6 years', 'Notice 30 days or less'];

  // Java Developer: 12 strong. m = which must-haves matched (1 = yes, 0 = no, null = missing in CV)
  const shortlist = [
    { id: 's1', name: 'Sameer Khan', exp: 5, notice: 'Immediate', loc: 'Pune', cur: 12, exp_ctc: 16, src: 'Naukri', m: [1, 1, 1, 1, 1, 1], line: 'Built payment microservices on Spring Boot 2.7 for 3 years', why: 'Matches 6 of 6 must-haves; 3 years of Spring Boot; can join immediately' },
    { id: 's2', name: 'Neeraj Patil', exp: 4, notice: '15 days', loc: 'Pune', cur: 10.5, exp_ctc: 14, src: 'LinkedIn', m: [1, 1, 1, 1, 1, 1], line: 'Migrated a loan engine from a monolith to 9 Spring services', why: 'Matches 6 of 6; fintech lending background; notice 15 days' },
    { id: 's3', name: 'Aisha Siddiqui', exp: 6, notice: '30 days', loc: 'Mumbai', cur: 18, exp_ctc: 23, src: 'Own database', m: [1, 1, 1, 1, 1, 1], line: 'Led a 4 person team on Kafka based settlement services', why: 'Matches 6 of 6; led a small team; open to Pune' },
    { id: 's4', name: 'Harsh Vardhan', exp: 3, notice: '30 days', loc: 'Pune', cur: 8, exp_ctc: 11, src: 'Naukri', m: [1, 1, 0, 1, 1, 1], line: 'REST APIs in Spring Boot, PostgreSQL, Docker', why: 'Matches 5 of 6; no microservices in the CV yet' },
    { id: 's5', name: 'Omkar Jadhav', exp: 4, notice: '15 days', loc: 'Pune', cur: 11, exp_ctc: 15, src: 'Referral', m: [1, 1, 1, 1, 1, 1], line: 'Spring Cloud gateway and config server for a card issuer', why: 'Matches 6 of 6; referred by a past Acme placement' },
    { id: 's6', name: 'Nikhil Rane', exp: 5, notice: '30 days', loc: 'Nashik', cur: 13, exp_ctc: 17, src: 'LinkedIn', m: [1, 1, 1, 1, 1, 1], line: 'Owns 6 Spring Boot services in a UPI switch', why: 'Matches 6 of 6; UPI experience fits Acme payments' },
    { id: 's7', name: 'Shreya Kapoor', exp: 3, notice: 'Immediate', loc: 'Pune', cur: 7.5, exp_ctc: 10, src: 'Naukri', m: [1, 1, 1, 1, 1, 1], line: 'Microservices with Spring Boot and MySQL, 2 years in banking', why: 'Matches 6 of 6; immediate joiner; lower salary band' },
    { id: 's8', name: 'Varun Bhat', exp: 6, notice: '30 days', loc: 'Bengaluru', cur: 19, exp_ctc: 25, src: 'LinkedIn', m: [1, 1, 1, 1, 1, 1], line: 'Designed event driven reconciliation on Spring and Kafka', why: 'Matches 6 of 6; expects above Acme range (₹22L)' },
    { id: 's9', name: 'Ritika Saxena', exp: 4, notice: '15 days', loc: 'Pune', cur: 10, exp_ctc: 13.5, src: 'Own database', m: [1, 1, 1, 1, 1, 1], line: 'Spring Boot services for an insurance claims platform', why: 'Matches 6 of 6; last placed by Northlane in 2023' },
    { id: 's10', name: 'Abhishek Pawar', exp: 5, notice: '45 days', loc: 'Pune', cur: 14, exp_ctc: 18, src: 'Naukri', m: [1, 1, 1, 1, 1, 0], line: 'Java 11, Spring Boot, AWS Lambda, Oracle SQL', why: 'Matches 5 of 6; notice is 45 days' },
    { id: 's11', name: 'Zoya Merchant', exp: 3, notice: '30 days', loc: 'Pune', cur: 9, exp_ctc: 12, src: 'Indeed', m: [1, 1, 1, 1, 1, 1], line: 'Built KYC microservices, Spring Boot and MongoDB', why: 'Matches 6 of 6; KYC work is close to Acme onboarding' },
    { id: 's12', name: 'Gaurav Tiwari', exp: 4, notice: null, loc: 'Pune', cur: null, exp_ctc: null, src: 'LinkedIn', m: [1, 1, 1, 1, 1, null], line: 'Spring Boot microservices, Redis, Jenkins pipelines', why: 'Matches 5 of 6; notice period not in the CV' },
  ];

  const drafts = [
    { id: 'd1', owner: 'priya', to: 'Kavya Reddy', role: 'java', channel: 'whatsapp', kind: 'Interview confirmation', reason: 'Interview with Acme today at 11:00 am. She hasn\'t confirmed since Friday.',
      text: 'Hi Kavya, Priya from Northlane Talent here. Confirming your interview with Acme Fintech today at 11:00 am. Here is the link: {meeting link}. Could you reply to confirm you\'re all set?', when: 'Send before 10:00 am' },
    { id: 'd2', owner: 'priya', to: 'Vikram Joshi', role: 'devops', channel: 'whatsapp', kind: 'Join check-in', reason: 'No reply for 5 days and he joins Orbit in 9 days.',
      text: 'Hi Vikram, hope the handover is going well. Could we have a quick call today about your joining on 23 Dec? I want to make sure everything is on track for you.', when: 'Send today' },
    { id: 'd3', owner: 'priya', to: 'Rohit Bansal', role: 'dataeng', channel: 'email', kind: 'Document request', reason: 'Acme needs payslips before the final round.',
      text: 'Hi Rohit, Acme Fintech has asked for your last 3 payslips before the final round. Could you share them by {deadline}? Thank you.', when: 'Send today' },
    { id: 'd4', owner: 'priya', to: 'Megha Sinha', role: 'frontend', channel: 'whatsapp', kind: 'Silent candidate nudge', reason: 'No reply for 4 days after round 1 with Zeta.',
      text: 'Hi Megha, just checking in after your first round with Zeta Logistics. Are you still keen on the role? Happy to answer any questions.', when: 'Send this morning' },
    { id: 'd5', owner: 'priya', to: 'Tanvi Desai', role: 'android', channel: 'email', kind: 'Interview confirmation', reason: 'Kestrel shared 2 slots. One needs to be picked.',
      text: 'Hi Tanvi, Kestrel Labs would like to meet you for round 2 on {interview date}. Please confirm if that works for you.', when: 'Send today' },
    { id: 'd6', owner: 'neha', to: 'Sana Qureshi', role: 'ux', channel: 'whatsapp', kind: 'Pre-interview check-in', reason: 'Interview with Nova at 3:00 pm today.', text: 'Hi Sana, all set for 3 pm with Nova Retail today?', when: 'Send at 2:40 pm' },
    { id: 'd7', owner: 'neha', to: 'Farhan Shaikh', role: 'accountant', channel: 'email', kind: 'Last working day', reason: 'Joins Zeta on 18 Jan. Last working day not confirmed.', text: 'Hi Farhan, could you confirm your last working day?', when: 'Send today' },
    { id: 'd8', owner: 'rahul', to: 'Karan Malhotra', role: 'backend', channel: 'email', kind: 'Re-approach', reason: 'Rediscover match for Backend Developer at Zeta.', text: 'Hi Karan, a backend role at Zeta Logistics may suit you.', when: 'Send today' },
    { id: 'd9', owner: 'rahul', to: 'Pooja Kamath', role: 'backend', channel: 'email', kind: 'Re-approach', reason: 'Rediscover match for Backend Developer at Zeta.', text: 'Hi Pooja, a backend role at Zeta Logistics may suit you.', when: 'Send today' },
  ];

  // Call capture: fields with source quotes. status per field: 'confirm' until a person confirms.
  const captures = [
    { id: 'c1', name: 'Rohan Mehta', role: 'java', via: 'Phone call', at: '9:05 am', length: '12 min', fields: [
      { k: 'notice', label: 'Notice period', v: '30 days', q: '"I\'m on 30 days, I think. I\'ll double check with HR."' },
      { k: 'lwd', label: 'Last working day', v: '13 Jan 2027', q: '"If I resign this week it would be mid January."' },
      { k: 'cur', label: 'Current CTC', v: '₹14.5L', q: '"Fourteen and a half, fixed."' },
      { k: 'exp', label: 'Expected CTC', v: '₹19L', q: '"Around 19 would make sense."' },
      { k: 'offers', label: 'Other offers', v: '1 verbal offer', q: '"One company has spoken to me about an offer."' },
    ] },
    { id: 'c2', name: 'Deepa Raghavan', role: 'dataeng', via: 'WhatsApp thread', at: '8:40 am', length: '14 messages', fields: [
      { k: 'notice', label: 'Notice period', v: '15 days', q: '"My notice is 15 days."' },
      { k: 'lwd', label: 'Last working day', v: null, q: 'Not mentioned in the thread' },
      { k: 'cur', label: 'Current CTC', v: '₹11L', q: '"Currently at 11 LPA."' },
      { k: 'exp', label: 'Expected CTC', v: '₹15L', q: '"Expecting 15."' },
      { k: 'offers', label: 'Other offers', v: 'None', q: '"No other offers right now."' },
    ] },
  ];

  const calls = [
    { id: 'k1', name: 'Kavya Reddy', role: 'java', draft: 'd1', reason: 'Replied on WhatsApp 2 hours ago, notice 15 days, interview with Acme today 11 am', ready: 'high', facts: { notice: '15 days', cur: '₹12L', exp: '₹15.5L', offers: 'None' } },
    { id: 'k2', name: 'Vikram Joshi', role: 'devops', join: 'j1', reason: 'Joins Orbit in 9 days, no reply for 5 days, holding 2 other offers', ready: 'risk', facts: { notice: '90 days', cur: '₹16L', exp: '₹21L', offers: '2 others' } },
    { id: 'k3', name: 'Deepa Raghavan', role: 'dataeng', capture: 'c2', reason: 'Notice 15 days, fits Data Engineer must-haves, asked to talk after 10 am', ready: 'high', facts: { notice: '15 days', cur: '₹11L', exp: '₹15L', offers: 'None' } },
    { id: 'k4', name: 'Sameer Khan', role: 'java', reason: 'Applied yesterday, immediate joiner, 6 of 6 must-haves for Java Developer', ready: 'high', facts: { notice: 'Immediate', cur: '₹12L', exp: '₹16L', offers: 'Unknown' } },
    { id: 'k5', name: 'Rohan Mehta', role: 'java', capture: 'c1', reason: 'Notice period from this morning\'s call needs a quick check', ready: 'mid', facts: { notice: '30 days', cur: '₹14.5L', exp: '₹19L', offers: '1 verbal' } },
  ];

  const join = [
    { id: 'j1', name: 'Vikram Joshi', role: 'devops', owner: 'priya', joins: '23 Dec', inDays: 9, fee: 3.6, signals: [
      { t: 'Holding 2 other offers', src: 'Confirmed', from: 'Call on 2 Dec' },
      { t: '90-day notice, buyout not confirmed', src: 'Confirmed', from: 'Offer form' },
      { t: 'No reply for 5 days', src: 'Calculated', from: 'Last WhatsApp, 9 Dec' },
      { t: 'Joining in 9 days', src: 'Calculated', from: 'Offer letter' },
    ] },
    { id: 'j2', name: 'Ananya Rao', role: 'qa', owner: 'priya', joins: '4 Jan', inDays: 21, fee: 2.4, signals: [] },
    { id: 'j3', name: 'Farhan Shaikh', role: 'accountant', owner: 'neha', joins: '18 Jan', inDays: 35, fee: 1.4, signals: [{ t: 'Last working day not confirmed', src: 'Calculated', from: 'Offer form' }] },
    { id: 'j4', name: 'Ishita Menon', role: 'python', owner: 'rahul', joins: '11 Jan', inDays: 28, fee: 3.1, signals: [] },
  ];

  const interviews = [
    { id: 'i1', time: '11:00 am', name: 'Kavya Reddy', role: 'java', round: 'Round 1', owner: 'priya', check: '10:30 to 10:50 am' },
    { id: 'i2', time: '12:30 pm', name: 'Manish Gupta', role: 'frontend', round: 'Round 2', owner: 'priya' },
    { id: 'i3', time: '3:00 pm', name: 'Sana Qureshi', role: 'ux', round: 'Round 1', owner: 'neha' },
    { id: 'i4', time: '4:30 pm', name: 'Arjun Pillai', role: 'dataeng', round: 'Final round', owner: 'priya' },
  ];

  const rediscover = {
    ba: [
      { name: 'Smita Kulkarni', yrs: 5, last: 'Mar 2025', why: 'BA at a lending startup; placed nowhere since' },
      { name: 'Irfan Ansari', yrs: 4, last: 'Nov 2024', why: 'Wrote requirements for a payments gateway' },
      { name: 'Prerna Joshi', yrs: 6, last: 'Jul 2025', why: 'Fintech BA, notice 30 days on file' },
      { name: 'Manoj Pillai', yrs: 3, last: 'Jan 2024', why: 'Banking ops to BA, Pune based' },
    ],
    backend: { count: 9, since2025: 3 },
  };

  const updates = [
    { id: 'u1', client: 'acme', subject: 'Northlane update: 4 roles, week of 14 Dec', lines: [
      { t: 'Java Developer: {java.submitted} profiles submitted so far, {java.interviewing} in interviews. Opening 3 is behind your 5 Dec date; we are adding a second recruiter and will send 3 more profiles by 18 Dec.', src: ['Java Developer pipeline', 'Interview calendar'] },
      { t: 'Business Analyst: {ba.submitted} submitted, {ba.interviewing} interviewing this week.', src: ['Business Analyst pipeline'] },
      { t: 'Data Engineer: {dataeng.submitted} submitted, final round with Arjun Pillai today at 4:30 pm.', src: ['Data Engineer pipeline'] },
      { t: 'Engineering Manager: {engmgr.submitted} submitted. We need your feedback on both by Friday.', src: ['Engineering Manager pipeline'] },
    ] },
    { id: 'u2', client: 'zeta', subject: 'Northlane update: 4 roles, week of 14 Dec', lines: [
      { t: 'Backend Developer: opened Friday, {backend.rediscovered} past candidates from our network are being contacted this week.', src: ['Rediscover results'] },
      { t: 'Frontend Developer: {frontend.submitted} submitted, round 2 with Manish Gupta today.', src: ['Frontend Developer pipeline'] },
      { t: 'Accountant: offer accepted, Farhan Shaikh joins on 18 Jan.', src: ['Offer record'] },
    ] },
    { id: 'u3', client: 'nova', subject: 'Northlane update: 4 roles, week of 14 Dec', lines: [
      { t: 'UX Designer: {ux.submitted} submitted, Sana Qureshi meets your team today at 3 pm.', src: ['UX Designer pipeline'] },
      { t: 'Sales Manager: {salesmgr.submitted} submitted. Could you share the 3 must-haves so we can sharpen the search?', src: ['Sales Manager pipeline'] },
    ] },
  ];

  const jobs = [
    { id: 'screening', name: 'Screening', icon: 'bx-filter-alt', did: 'Ranked 1,240 applicants across 9 roles this week', unit: 'to review' },
    { id: 'rediscover', name: 'Rediscover', icon: 'bx-history', did: 'Found 21 past candidates for 4 roles this week', unit: 'to review' },
    { id: 'followups', name: 'Follow-ups', icon: 'bx-message-rounded-dots', did: '37 drafts prepared this week, 26 sent by your team, 2 skipped', unit: 'drafts' },
    { id: 'joinwatch', name: 'Join watch', icon: 'bx-shield-quarter', did: 'Watching 4 offers until joining day and 6 people in their 90-day guarantee', unit: 'with signals' },
    { id: 'updates', name: 'Client updates', icon: 'bx-envelope', did: '3 Monday updates drafted from live pipelines', unit: 'to approve' },
    { id: 'capture', name: 'Call capture', icon: 'bx-phone-call', did: '2 calls captured this morning', unit: 'to confirm' },
  ];

  const month = { target: 8, joined: 3, joinedNames: ['Kiran Shetty, Acme', 'Mohit Arora, Kestrel', 'Leena Dsouza, Nova'] };
  const week = { screened: 1240, rediscovered: 21, drafts: 37, offersJoined: 11, offersMade: 16 };
  const recruiterMonth = { submissions: 14, submissionsTarget: 20, placements: 1, placementsTarget: 3,
    // Priya's submissions per day, 1 to 14 Dec (adds up to submissions)
    daily: [2, 1, 0, 3, 0, 0, 1, 2, 0, 3, 2, 0, 0, 0] };

  return { now, people, clients, roles, mustHaves, shortlist, drafts, captures, calls, join, interviews, rediscover, updates, jobs, month, week, recruiterMonth };
})();
