require('dotenv').config();

const { connectDB } = require('../config/db');
const User = require('../models/User');
const Volunteer = require('../models/Volunteer');
const Task = require('../models/Task');
const Application = require('../models/Application');

async function seed() {
  await connectDB();

  await Promise.all([
    Application.deleteMany({}),
    Task.deleteMany({}),
    Volunteer.deleteMany({}),
    User.deleteMany({}),
  ]);

  const passwordHash = await User.hashPassword('password123');
  const ngo = await User.create({
    name: 'Demo NGO Admin',
    orgName: 'Helping Hands Foundation',
    email: 'ngo@demo.com',
    passwordHash,
    role: 'ngo',
  });

  const volunteers = await Volunteer.insertMany([
    {
      fullName: 'Aarav Mehta',
      email: 'aarav@example.com',
      phone: '9876543210',
      city: 'Mumbai',
      latitude: 19.076,
      longitude: 72.8777,
      geo: { type: 'Point', coordinates: [72.8777, 19.076] },
      skills: ['teaching', 'mentoring', 'communication'],
      availability: 'weekends',
      preferredCause: 'education',
    },
    {
      fullName: 'Diya Sharma',
      email: 'diya@example.com',
      phone: '9876501234',
      city: 'Delhi',
      latitude: 28.6139,
      longitude: 77.209,
      geo: { type: 'Point', coordinates: [77.209, 28.6139] },
      skills: ['first aid', 'patient support', 'coordination'],
      availability: 'weekdays',
      preferredCause: 'health',
    },
    {
      fullName: 'Kabir Singh',
      email: 'kabir@example.com',
      phone: '9988776655',
      city: 'Bengaluru',
      latitude: 12.9716,
      longitude: 77.5946,
      geo: { type: 'Point', coordinates: [77.5946, 12.9716] },
      skills: ['plantation', 'cleanup', 'teamwork'],
      availability: 'weekends',
      preferredCause: 'environment',
    },
    {
      fullName: 'Ananya Iyer',
      email: 'ananya@example.com',
      phone: '9123456780',
      city: 'Chennai',
      latitude: 13.0827,
      longitude: 80.2707,
      geo: { type: 'Point', coordinates: [80.2707, 13.0827] },
      skills: ['cooking', 'packaging', 'logistics'],
      availability: 'part-time',
      preferredCause: 'food',
    },
    {
      fullName: 'Rohan Gupta',
      email: 'rohan@example.com',
      phone: '9000011111',
      city: 'Mumbai',
      latitude: 19.0896,
      longitude: 72.8656,
      geo: { type: 'Point', coordinates: [72.8656, 19.0896] },
      skills: ['driving', 'distribution', 'route planning'],
      availability: 'full-time',
      preferredCause: 'food',
    },
    {
      fullName: 'Sara Khan',
      email: 'sara@example.com',
      phone: '9111122222',
      city: 'Delhi',
      latitude: 28.5355,
      longitude: 77.391,
      geo: { type: 'Point', coordinates: [77.391, 28.5355] },
      skills: ['crowd management', 'communication', 'fundraising'],
      availability: 'weekends',
      preferredCause: 'community',
    },
    {
      fullName: 'Vikram Rao',
      email: 'vikram@example.com',
      phone: '9222233333',
      city: 'Bengaluru',
      latitude: 12.9352,
      longitude: 77.6245,
      geo: { type: 'Point', coordinates: [77.6245, 12.9352] },
      skills: ['data entry', 'excel', 'reporting'],
      availability: 'weekdays',
      preferredCause: 'community',
    },
    {
      fullName: 'Meera Nair',
      email: 'meera@example.com',
      phone: '9333344444',
      city: 'Chennai',
      latitude: 13.05,
      longitude: 80.252,
      geo: { type: 'Point', coordinates: [80.252, 13.05] },
      skills: ['first aid', 'training', 'public speaking'],
      availability: 'weekends',
      preferredCause: 'disaster-relief',
    },
    {
      fullName: 'Arjun Patel',
      email: 'arjun@example.com',
      phone: '9444455555',
      city: 'Ahmedabad',
      latitude: 23.0225,
      longitude: 72.5714,
      geo: { type: 'Point', coordinates: [72.5714, 23.0225] },
      skills: ['photography', 'social media', 'storytelling'],
      availability: 'part-time',
      preferredCause: 'environment',
    },
    {
      fullName: 'Nisha Verma',
      email: 'nisha@example.com',
      phone: '9555566666',
      city: 'Pune',
      latitude: 18.5204,
      longitude: 73.8567,
      geo: { type: 'Point', coordinates: [73.8567, 18.5204] },
      skills: ['teaching', 'content creation', 'planning'],
      availability: 'weekdays',
      preferredCause: 'education',
    },
  ]);

  const tasks = await Task.insertMany([
    {
      createdBy: ngo._id,
      title: 'Weekend Community Tutoring Camp',
      description: 'Support school students with basic math and reading sessions for 2 hours.',
      requiredSkills: ['teaching', 'mentoring'],
      location: 'Mumbai',
      latitude: 19.076,
      longitude: 72.8777,
      geo: { type: 'Point', coordinates: [72.8777, 19.076] },
      date: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
      urgency: 'medium',
      volunteersNeeded: 6,
      category: 'education',
      status: 'open',
    },
    {
      createdBy: ngo._id,
      title: 'Health Check-up Registration Desk',
      description: 'Help manage queue, register patients, and coordinate with doctors at a local camp.',
      requiredSkills: ['coordination', 'communication'],
      location: 'Delhi',
      latitude: 28.6139,
      longitude: 77.209,
      geo: { type: 'Point', coordinates: [77.209, 28.6139] },
      date: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
      urgency: 'high',
      volunteersNeeded: 4,
      category: 'health',
      status: 'open',
    },
    {
      createdBy: ngo._id,
      title: 'Lake Cleanup Drive',
      description: 'Join a team to clean up plastic waste near the lake and segregate collected waste.',
      requiredSkills: ['cleanup', 'teamwork'],
      location: 'Bengaluru',
      latitude: 12.9716,
      longitude: 77.5946,
      geo: { type: 'Point', coordinates: [77.5946, 12.9716] },
      date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      urgency: 'low',
      volunteersNeeded: 20,
      category: 'environment',
      status: 'open',
    },
    {
      createdBy: ngo._id,
      title: 'Food Packet Packing & Distribution',
      description: 'Pack meals and assist in distribution for an evening food drive.',
      requiredSkills: ['packaging', 'logistics', 'distribution'],
      location: 'Chennai',
      latitude: 13.0827,
      longitude: 80.2707,
      geo: { type: 'Point', coordinates: [80.2707, 13.0827] },
      date: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      urgency: 'high',
      volunteersNeeded: 10,
      category: 'food',
      status: 'open',
    },
    {
      createdBy: ngo._id,
      title: 'Disaster Relief Kit Sorting (Mock Drill)',
      description: 'Sort and label relief kits, practice quick allocation and reporting as part of a drill.',
      requiredSkills: ['reporting', 'coordination'],
      location: 'Delhi',
      latitude: 28.6139,
      longitude: 77.209,
      geo: { type: 'Point', coordinates: [77.209, 28.6139] },
      date: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
      urgency: 'medium',
      volunteersNeeded: 8,
      category: 'disaster-relief',
      status: 'open',
    },
  ]);

  console.log('Seed completed');
  console.log('Demo NGO login: ngo@demo.com / password123');
  console.log(`Inserted volunteers: ${volunteers.length}`);
  console.log(`Inserted tasks: ${tasks.length}`);

  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
