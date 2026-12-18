export const SECTION =
    "max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-12 scroll-mt-20";

export default function SectionHeader({ title }: { title: string }) {
    return (
        <h2 className="mb-8 text-2xl font-bold text-neutral-900 dark:text-white">
            {title}
        </h2>
    );
}
