import express from 'express'
import admin from 'firebase-admin'
import auth from '../middleware/auth.js'

const router = express.Router()

// Get profile from Realtime DB
router.get('/profile', auth, async (req, res) => {
  try {
    const snapshot = await admin.database().ref(`users/${req.user.uid}`).once('value')
    res.json(snapshot.exists() ? snapshot.val() : {})
  } catch (err) {
    console.error(err)
    res.status(500).json({ message: 'Error fetching profile' })
  }
})

// Register / update profile in Realtime DB
router.post('/register-extra', auth, async (req, res) => {
  const { name, mobile, authority } = req.body
  try {
    await admin.database().ref(`users/${req.user.uid}`).set({
      name,
      mobile,
      authority
    })
    res.json({ message: "Profile registered successfully" })
  } catch (err) {
    console.error(err)
    res.status(500).json({ message: 'Error saving profile' })
  }
})

export default router
