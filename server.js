const express = require('express');
const axios = require('axios');
const cors = require('cors');

const app = express();
const port = 5000;

const PAYSTACK_SECRET_KEY = 'sk_live_3136db0bc7742e8c6e46591188a578436cb9eed8';

app.use(cors());
app.use(express.json());

let fundraisingData = {
    totalRaised: 0,
    transactions: [],
    goal: 5000000
};

app.get('/api/status', (req, res) => {
    fundraisingData.transactions.sort((a, b) => new Date(b.date) - new Date(a.date));
    res.json({
        totalRaised: fundraisingData.totalRaised,
        transactions: fundraisingData.transactions.slice(0, 10),
        goal: fundraisingData.goal
    });
});

app.post('/api/verify', async (req, res) => {
    const { reference } = req.body;

    if (!reference) {
        return res.status(400).json({ status: 'error', message: 'Missing transaction reference' });
    }

    try {
        const response = await axios.get(
            `https://api.paystack.co/transaction/verify/${reference}`,
            {
                headers: {
                    Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
                    'Content-Type': 'application/json',
                },
            }
        );

        const data = response.data;

        if (data.status && data.data.status === 'success') {
            const amountInNaira = data.data.amount / 100;
            const donorEmail = data.data.customer.email || 'Anonymous';
            const donorName = donorEmail.substring(0, donorEmail.indexOf('@')) || 'Anonymous Donor';

            fundraisingData.totalRaised += amountInNaira;
            fundraisingData.transactions.push({
                name: donorName,
                amount: amountInNaira,
                date: new Date(),
            });

            return res.json({ status: 'success', message: 'Payment verified and recorded.' });
        } else {
            return res.status(400).json({ status: 'error', message: 'Payment verification failed.' });
        }
    } catch (error) {
        console.error('Paystack verification error:', error.message);
        return res.status(500).json({ status: 'error', message: 'Server verification error.' });
    }
});

app.listen(port, () => {
    console.log(`SRC Fundraising API running at http://localhost:${port}`);
});
