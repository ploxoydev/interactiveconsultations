import { requireAdmin } from '@/lib/auth';
import { getTaCourse } from '@/lib/ta-course/store';
import { AdminTaEditor } from '@/components/ta-course/admin-ta-editor';

export const dynamic = 'force-dynamic';

export default async function AdminTaCoursePage() {
  await requireAdmin();
  const course = await getTaCourse();
  return <AdminTaEditor initialCourse={course} />;
}
