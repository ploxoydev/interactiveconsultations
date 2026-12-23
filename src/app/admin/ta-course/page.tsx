import { requireAdmin } from '@/lib/auth';
import { getTaCourse, getTaFunnelSummary } from '@/lib/ta-course/store';
import { AdminTaEditor } from '@/components/ta-course/admin-ta-editor';

export const dynamic = 'force-dynamic';

export default async function AdminTaCoursePage() {
  await requireAdmin();
  const [course, funnel] = await Promise.all([
    getTaCourse(),
    getTaFunnelSummary(),
  ]);
  return <AdminTaEditor initialCourse={course} funnel={funnel} />;
}
