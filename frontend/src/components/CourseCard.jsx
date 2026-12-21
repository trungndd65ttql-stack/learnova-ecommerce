import { Link } from 'react-router-dom';
import { Clock, Star, Users } from 'lucide-react';
import { formatDuration, formatVnd } from '../api';

export default function CourseCard({ course }) {
  const effective = course.discountPrice ?? course.price;
  const hasDiscount = course.discountPrice !== null && course.discountPrice < course.price;

  return (
    <Link
      to={`/courses/${course.slug}`}
      className="card-hover group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
    >
      <div className="relative aspect-video overflow-hidden bg-slate-900">
        <img
          src={course.thumbnailUrl}
          alt={course.title}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {course.isBestseller && (
            <span className="rounded-full bg-orange-600 px-2.5 py-0.5 text-xs font-bold text-white shadow">
              Bán chạy
            </span>
          )}
          <span className="rounded-full bg-slate-900/80 px-2.5 py-0.5 text-xs font-medium text-white backdrop-blur">
            {course.level}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <span className="text-xs font-semibold uppercase tracking-wide text-blue-700">
          {course.categoryName}
        </span>
        <h3 className="mt-1 line-clamp-2 text-base font-bold text-slate-900 group-hover:text-blue-700">
          {course.title}
        </h3>
        <p className="mt-1.5 line-clamp-2 text-xs text-slate-600">{course.shortDescription}</p>

        <div className="mt-3 flex items-center gap-2 text-xs text-slate-600">
          <img
            src={course.instructorAvatar || '/images/avatars/inst-1.svg'}
            alt={course.instructorName}
            className="h-6 w-6 rounded-full object-cover"
          />
          <span className="truncate font-medium text-slate-700">{course.instructorName}</span>
        </div>

        <div className="mt-3 flex items-center gap-3 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
            <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
            {Number(course.rating || 4.8).toFixed(1)}
            <span className="font-normal text-slate-400">({course.reviewCount || 0})</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <Users className="h-3.5 w-3.5" />
            {course.studentCount || 0}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            {formatDuration(course.totalDurationMinutes)}
          </span>
        </div>

        <div className="mt-auto flex items-baseline justify-between border-t border-slate-100 pt-3">
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-extrabold text-blue-800">{formatVnd(effective)}</span>
            {hasDiscount && (
              <span className="text-xs text-slate-400 line-through">{formatVnd(course.price)}</span>
            )}
          </div>
          <span className="shrink-0 whitespace-nowrap text-xs font-semibold text-orange-600 group-hover:underline">
            Xem chi tiết →
          </span>
        </div>
      </div>
    </Link>
  );
}
