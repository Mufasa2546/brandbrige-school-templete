
INSERT INTO public.user_roles (user_id, role, school_id)
SELECT u.id, 'super_admin'::app_role, NULL
FROM auth.users u
WHERE u.email = 'kupamash16@gmail.com'
ON CONFLICT (user_id, role, school_id) DO NOTHING;

INSERT INTO public.user_roles (user_id, role, school_id)
SELECT u.id, 'school_admin'::app_role, 'ac8fec0e-ef90-4160-8709-c0c820f22b2a'
FROM auth.users u
WHERE u.email = 'kupamash16@gmail.com'
ON CONFLICT (user_id, role, school_id) DO NOTHING;
