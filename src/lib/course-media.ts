export function courseMediaUrl(asset:string) {
  const basePath=process.env.NEXT_PUBLIC_BASE_PATH??"";
  const mediaPath=process.env.NEXT_PUBLIC_COURSE_MEDIA_PATH??"/course-media";
  return `${basePath}${mediaPath}/${asset}`;
}
