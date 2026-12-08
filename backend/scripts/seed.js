require('dotenv').config();
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Customer = require('../models/Customer');
const Hub = require('../models/Hub');

const SEED_HUBS = [
  {
    name: 'Mumbai Central Hub',
    city: 'Mumbai',
    pincode: '400001',
    isOperational: true
  },
  {
    name: 'Bengaluru Tech Park Hub',
    city: 'Bengaluru',
    pincode: '560001',
    isOperational: true
  },
  {
    name: 'Delhi North Logistics Hub',
    city: 'New Delhi',
    pincode: '110001',
    isOperational: true
  },
  {
    name: 'Pune Maintenance Depot',
    city: 'Pune',
    pincode: '411001',
    isOperational: false
  }
];

async function seedDatabase() {
  try {
    await connectDB();

    for (const hubData of SEED_HUBS) {
      await Hub.findOneAndUpdate(
        { name: hubData.name, pincode: hubData.pincode },
        { $set: hubData },
        { upsert: true, new: true, runValidators: true }
      );
    }

    const agentEmail = process.env.SEED_AGENT_EMAIL || 'agent@swiftparcel.com';
    const agentPassword = process.env.SEED_AGENT_PASSWORD || 'Agent@1234';
    const hashedAgentPassword = await bcrypt.hash(agentPassword, 10);

    await Customer.findOneAndUpdate(
      { email: agentEmail.toLowerCase() },
      {
        $set: {
          name: 'SwiftParcel Delivery Agent',
          email: agentEmail.toLowerCase(),
          password: hashedAgentPassword,
          phone: '9876543210',
          role: 'agent'
        }
      },
      { upsert: true, new: true, runValidators: true }
    );

    const demoCustomerEmail = process.env.SEED_CUSTOMER_EMAIL || 'customer@swiftparcel.com';
    const demoCustomerPassword = process.env.SEED_CUSTOMER_PASSWORD || 'Customer@1234';
    const hashedCustomerPassword = await bcrypt.hash(demoCustomerPassword, 10);

    await Customer.findOneAndUpdate(
      { email: demoCustomerEmail.toLowerCase() },
      {
        $set: {
          name: 'Aarav Sharma',
          email: demoCustomerEmail.toLowerCase(),
          password: hashedCustomerPassword,
          phone: '9123456780',
          role: 'customer'
        }
      },
      { upsert: true, new: true, runValidators: true }
    );

    const hubCount = await Hub.countDocuments();
    const operationalCount = await Hub.countDocuments({ isOperational: true });
    console.log(`Seed complete: ${hubCount} hubs (${operationalCount} operational, ${hubCount - operationalCount} non-operational).`);
    console.log(`Seeded agent account: ${agentEmail} / ${agentPassword}`);
    console.log(`Seeded customer account: ${demoCustomerEmail} / ${demoCustomerPassword}`);
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
}

seedDatabase();
