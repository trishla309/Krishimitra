import { getCurrentSession } from '../../../../lib/auth.js';
import connectDB from '../../../../lib/db.js';
import CropDiagnosis from '../../../../models/CropDiagnosis.js';

export async function GET(request) {
  try {
    const session = await getCurrentSession(request);
    if (!session || !session.userId) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();

    const history = await CropDiagnosis.find({ user: session.userId })
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();

    const serializable = history.map((item) => ({
      ...item,
      _id: item._id.toString(),
      user: item.user.toString(),
      createdAt: item.createdAt?.toISOString(),
      updatedAt: item.updatedAt?.toISOString(),
    }));

    return Response.json({ success: true, history: serializable });
  } catch (error) {
    console.error('Error fetching diagnosis history:', error);
    return Response.json({ error: 'Failed to fetch history' }, { status: 500 });
  }
}
