import React from 'react';

export const PostCardSkeleton = () => {
  return (
    <div className="bg-white dark:bg-darkBg-card border border-slate-200 dark:border-darkBg-border rounded-2xl p-5 shadow-sm space-y-4">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-full skeleton-shimmer" />
        <div className="space-y-2 flex-1">
          <div className="h-4 w-32 rounded skeleton-shimmer" />
          <div className="h-3 w-20 rounded skeleton-shimmer" />
        </div>
      </div>
      {/* Content */}
      <div className="space-y-2 pt-2">
        <div className="h-4 w-full rounded skeleton-shimmer" />
        <div className="h-4 w-5/6 rounded skeleton-shimmer" />
      </div>
      {/* Image Area */}
      <div className="h-64 w-full rounded-xl skeleton-shimmer mt-2" />
      {/* Footer buttons */}
      <div className="flex justify-between items-center pt-2">
        <div className="h-6 w-12 rounded skeleton-shimmer" />
        <div className="h-6 w-12 rounded skeleton-shimmer" />
        <div className="h-6 w-12 rounded skeleton-shimmer" />
        <div className="h-6 w-12 rounded skeleton-shimmer" />
      </div>
    </div>
  );
};

export const UserCardSkeleton = () => {
  return (
    <div className="flex items-center justify-between p-3 border border-slate-100 dark:border-darkBg-border/50 rounded-xl">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full skeleton-shimmer" />
        <div className="space-y-1.5">
          <div className="h-3.5 w-24 rounded skeleton-shimmer" />
          <div className="h-3 w-32 rounded skeleton-shimmer" />
        </div>
      </div>
      <div className="w-16 h-8 rounded-lg skeleton-shimmer" />
    </div>
  );
};

export const ProfileSkeleton = () => {
  return (
    <div className="space-y-6">
      {/* Cover / Profile Photo */}
      <div className="relative">
        <div className="h-48 w-full rounded-b-2xl skeleton-shimmer" />
        <div className="absolute -bottom-16 left-6 border-4 border-slate-50 dark:border-darkBg w-32 h-32 rounded-full skeleton-shimmer" />
      </div>
      {/* Stats buttons */}
      <div className="flex justify-end pt-4 pr-6">
        <div className="w-24 h-9 rounded-full skeleton-shimmer" />
      </div>
      {/* Details */}
      <div className="px-6 pt-4 space-y-4">
        <div className="space-y-2">
          <div className="h-6 w-48 rounded skeleton-shimmer" />
          <div className="h-4 w-32 rounded skeleton-shimmer" />
        </div>
        <div className="space-y-2">
          <div className="h-4 w-full rounded skeleton-shimmer" />
          <div className="h-4 w-3/4 rounded skeleton-shimmer" />
        </div>
        {/* Stats */}
        <div className="flex gap-6 pt-2">
          <div className="h-5 w-20 rounded skeleton-shimmer" />
          <div className="h-5 w-20 rounded skeleton-shimmer" />
          <div className="h-5 w-20 rounded skeleton-shimmer" />
        </div>
      </div>
    </div>
  );
};

export const ChatSkeleton = () => {
  return (
    <div className="space-y-4 p-4 h-full flex flex-col justify-end">
      <div className="flex gap-3 max-w-[70%]">
        <div className="w-8 h-8 rounded-full skeleton-shimmer mt-auto" />
        <div className="h-10 w-44 rounded-2xl skeleton-shimmer" />
      </div>
      <div className="flex gap-3 max-w-[70%] self-end">
        <div className="h-12 w-52 rounded-2xl skeleton-shimmer" />
      </div>
      <div className="flex gap-3 max-w-[70%]">
        <div className="w-8 h-8 rounded-full skeleton-shimmer mt-auto" />
        <div className="h-8 w-32 rounded-2xl skeleton-shimmer" />
      </div>
      <div className="flex gap-3 max-w-[70%] self-end">
        <div className="h-10 w-40 rounded-2xl skeleton-shimmer" />
      </div>
    </div>
  );
};
