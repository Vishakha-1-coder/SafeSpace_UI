// Profile.jsx
import { useEffect, useState } from "react";
import { ref, get, child } from "firebase/database";
import { auth, db } from "../firebaseClient";
import { onAuthStateChanged } from "firebase/auth";
import "./Profile.css";

export default function Profile() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        const userRef = ref(db);
        const snapshot = await get(child(userRef, `users/${user.uid}`));
        if (snapshot.exists()) {
          setProfile(snapshot.val());
        }
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (loading) return <div className="text-center mt-5">Loading profile...</div>;

  if (!profile)
    return (
      <div className="container mt-5">
        <h3 className="text-center">No profile found.</h3>
      </div>
    );

  return (
    <section className="profile-container">
      <h2 className="profile-title">My Profile</h2>
      <div className="profile-card">
        <div className="profile-row"><strong>Name:</strong> {profile.name}</div>
        <div className="profile-row"><strong>Mobile:</strong> {profile.mobile}</div>
        <div className="profile-row"><strong>Department:</strong> {profile.department}</div>
        <div className="profile-row"><strong>ID:</strong> {profile.id}</div>
        <div className="profile-row"><strong>Email:</strong> {profile.email}</div>
      </div>
    </section>
  );
}
