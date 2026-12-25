import { Link } from 'react-router-dom';
import { Clock, Star, Users } from 'lucide-react';
import { formatDuration, formatVnd } from '../api';

export default function CourseCard({ course }) {
  const effective = course.discountPrice ?? course.price;
  const hasDiscount = course.discountPrice !== null && course.discountPrice < course.price;
  const discountPercent = hasDiscount
    ? Math.round(((course.price - course.discountPrice) / course.price) * 100)
    : 0;

  return (
    <Link
      to={`/courses/${course.slug}`}
      className="card-hover group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs hover:border-blue-300"
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-slate-900">
        <img
          src={course.thumbnailUrl}
          alt={course.title}
          loading="eager"
          decoding="sync"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        {course.isBestseller && (
          <span className="absolute left-3 top-3 rounded-full bg-orange-600 px-2.5 py-0.5 text-[11px] font-bold text-white shadow-sm">
            Bán chạy
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-xs font-medium text-blue-700">
            {course.categoryName}
          </span>
          <span className="shrink-0 text-xs text-slate-400">{course.level}</span>
        </div>

        <h3 className="mt-1.5 line-clamp-2 text-[14.5px] font-semibold leading-snug text-slate-900 group-hover:text-blue-700">
          {course.title}
        </h3>

        <div className="mt-2.5 flex items-center gap-2 text-xs text-slate-500">
          <img
            src={course.instructorAvatar || '/images/avatars/inst-1.svg'}
            alt={course.instructorName}
            className="h-5 w-5 rounded-full object-cover"
          />
          <span className="truncate">{course.instructorName}</span>
        </div>

        <div className="mt-2.5 flex items-center gap-3 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
            <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
            {Number(course.rating || 4.8).toFixed(1)}
            <span className="font-normal text-slate-400">({course.reviewCount || 0})</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <Users className="h-3.5 w-3.5 text-slate-400" />
            {course.studentCount || 0}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-slate-400" />
            {formatDuration(course.totalDurationMinutes)}
          </span>
        </div>

        <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-3">
          <div className="flex items-baseline gap-2">
            <span className="text-[15px] font-bold text-blue-800">{formatVnd(effective)}</span>
            {hasDiscount && (
              <span className="text-xs text-slate-400 line-through">{formatVnd(course.price)}</span>
            )}
          </div>
          {hasDiscount && (
            <span className="rounded-md bg-orange-50 px-1.5 py-0.5 text-[11px] font-semibold text-orange-600">
              -{discountPercent}%
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
