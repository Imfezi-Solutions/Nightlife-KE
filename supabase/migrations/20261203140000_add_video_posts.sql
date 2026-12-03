alter table public.social_posts
  add column if not exists video_url text;

update storage.buckets
set file_size_limit = 62914560,
    allowed_mime_types = array[
      'image/jpeg','image/png','image/webp','image/gif',
      'video/mp4','video/webm','video/quicktime'
    ]::text[]
where id = 'social-media';
