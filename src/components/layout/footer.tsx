export function Footer() {
  return (
    <footer className="border-t border-slate-800 mt-auto py-6 px-4">
      <p className="text-center text-xs text-slate-600 max-w-2xl mx-auto leading-relaxed">
        Образовательный материал. Не является индивидуальной инвестиционной или налоговой рекомендацией.
        Прошлые результаты не гарантируют будущих.
        {' '}© {new Date().getFullYear()} АЛЬФА
      </p>
    </footer>
  );
}
