// ปุ่ม "ฉายรูป" ธีมเป็นคนวางตำแหน่งและให้คลาสตามหน้าตาของตัวเอง
export default function SlideshowButton({ className, onClick }: { className: string; onClick: () => void }) {
  return (
    <button type="button" className={`cursor-pointer max-md:min-w-11 max-md:justify-center ${className}`} onClick={onClick} data-slideshow-button>
      <svg aria-hidden className="h-5 w-5 flex-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.8">
        <path d="M7 4l13 8-13 8Z" />
      </svg>
      <span className="max-md:sr-only">ฉายรูป</span>
    </button>
  )
}
