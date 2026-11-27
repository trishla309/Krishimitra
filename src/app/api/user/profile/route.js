import { NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth';
import connectDB from '@/lib/db';
import User from '@/models/User';

export async function POST(request) {
  try {
    const session = await getCurrentSession();
    if (!session || !session.userId) {
      return NextResponse.json(
        { error: 'Unauthorized. Please sign in.' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { fullName, phone, email } = body;

    if (!fullName || typeof fullName !== 'string' || !fullName.trim()) {
      return NextResponse.json(
        { error: 'Full Name is required.' },
        { status: 400 }
      );
    }

    const updateFields = {
      fullName: fullName.trim(),
    };

    if (typeof phone === 'string' && phone.trim()) {
      updateFields.phone = phone.trim();
    }
    if (typeof email === 'string' && email.trim()) {
      updateFields.email = email.trim().toLowerCase();
    }

    await connectDB();
    const updatedUser = await User.findByIdAndUpdate(
      session.userId,
      { $set: updateFields },
      { new: true }
    )
      .select('-password')
      .lean();

    if (!updatedUser) {
      return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      user: {
        ...updatedUser,
        _id: updatedUser._id.toString(),
      },
    });
  } catch (error) {
    console.error('Update User Profile Error:', error);
    return NextResponse.json(
      { error: error?.code === 11000 ? 'Email or phone already in use.' : 'Failed to update profile.' },
      { status: 500 }
    );
  }
}
