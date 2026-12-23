import { requireAuth } from '@/lib/auth';
import { getTaCourse, getTaProgressForUser } from '@/lib/ta-course/store';
import { TaCoursePlayer } from '@/components/ta-course/ta-course-player';

export const dynamic = 'force-dynamic';

export default async function TehanalizCoursePage() {
  const user = await requireAuth();
  const [course, progress] = await Promise.all([
    getTaCourse(),
    getTaProgressForUser(user.id),
  ]);

  return (
    <TaCoursePlayer
      course={course}
      initialProgress={progress}
      isAdmin={user.role === 'admin'}
    />
  );
}
