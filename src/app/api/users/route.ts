import { NextResponse } from 'next/server';
import { getAllowedUsers, addAllowedUser, removeAllowedUser, isUserAllowed } from '@/lib/firebase-admin';

export async function GET() {
  try {
    const users = await getAllowedUsers();
    return NextResponse.json(users);
  } catch (error) {
    console.error('Error fetching users:', error);
    return NextResponse.json({ error: 'Failed to fetch users' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { githubUsername, role } = await request.json();
    
    if (!githubUsername || !role) {
      return NextResponse.json({ error: 'Missing githubUsername or role' }, { status: 400 });
    }
    
    if (role !== 'admin' && role !== 'user') {
      return NextResponse.json({ error: 'Invalid role' }, { status: 400 });
    }
    
    const userId = await addAllowedUser(githubUsername, role);
    return NextResponse.json({ success: true, id: userId });
  } catch (error: any) {
    console.error('Error adding user:', error);
    return NextResponse.json({ error: error.message || 'Failed to add user' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('id');
    
    if (!userId) {
      return NextResponse.json({ error: 'Missing user id' }, { status: 400 });
    }
    
    await removeAllowedUser(userId);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error removing user:', error);
    return NextResponse.json({ error: 'Failed to remove user' }, { status: 500 });
  }
}

// Check if a user is allowed
export async function PUT(request: Request) {
  try {
    const { githubUsername } = await request.json();
    
    if (!githubUsername) {
      return NextResponse.json({ error: 'Missing githubUsername' }, { status: 400 });
    }
    
    const result = await isUserAllowed(githubUsername);
    return NextResponse.json(result);
  } catch (error) {
    console.error('Error checking user:', error);
    return NextResponse.json({ error: 'Failed to check user' }, { status: 500 });
  }
}