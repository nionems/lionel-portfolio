import Image from 'next/image';

export default function ProfileImage() {
  return (
    <div className="flex justify-center mb-4 md:mb-6">
      <div className="relative w-32 h-32 md:w-40 md:h-40 lg:w-48 lg:h-48 rounded-full overflow-hidden ring-4 ring-purple-200 dark:ring-purple-800 shadow-lg bg-gray-100 dark:bg-gray-700">
        <Image
          src="/images/FA2_5340_2_edited.png"
          alt="Lionel - Developer"
          fill
          priority
          sizes="(max-width: 768px) 128px, (max-width: 1024px) 160px, 192px"
          className="object-contain"
        />
      </div>
    </div>
  );
}
