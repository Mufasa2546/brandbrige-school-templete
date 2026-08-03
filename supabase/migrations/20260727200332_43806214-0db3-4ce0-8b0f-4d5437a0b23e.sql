WITH photos AS (
  SELECT * FROM (VALUES
    (0,'photo-1497633762265-9d179a990aa6'),
    (1,'photo-1503676260728-1c00da094a0b'),
    (2,'photo-1571260899304-425eee4c7efc'),
    (3,'photo-1580582932707-520aed937b7b'),
    (4,'photo-1588072432836-e10032774350'),
    (5,'photo-1523240795612-9a054b0db644'),
    (6,'photo-1509062522246-3755977927d7'),
    (7,'photo-1427504494785-3a9ca7044f45'),
    (8,'photo-1610484826967-09c5720778c7'),
    (9,'photo-1594708767771-a5e9d3012a67'),
    (10,'photo-1596496050827-8299e0220de1'),
    (11,'photo-1613896640137-bb5b31496315'),
    (12,'photo-1509909756405-be0199881695'),
    (13,'photo-1541339907198-e08756dedf3f'),
    (14,'photo-1524178232363-1fb2b075b655'),
    (15,'photo-1517486808906-6ca8b3f04846'),
    (16,'photo-1607013251379-e6eecfffe234'),
    (17,'photo-1584824486509-112e4181ff6b'),
    (18,'photo-1516979187457-637abb4f9353'),
    (19,'photo-1522661067900-ab829854a57f')
  ) AS p(idx, pid)
),
ranked AS (
  SELECT g.id, ROW_NUMBER() OVER (PARTITION BY g.school_id ORDER BY g.sort_order NULLS LAST, g.created_at) - 1 AS rn
  FROM public.gallery_images g
  WHERE g.image_url LIKE '%unsplash.com%'
)
UPDATE public.gallery_images gi
SET image_url = 'https://images.unsplash.com/' || p.pid || '?auto=format&fit=crop&w=1200&q=80'
FROM ranked r
JOIN photos p ON p.idx = (r.rn % 20)
WHERE gi.id = r.id;