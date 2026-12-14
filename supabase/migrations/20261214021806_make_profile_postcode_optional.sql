-- 新旧クライアントの併存期間中、旧版が送る郵便番号も保存しない。
-- 既存値の一括削除は別途行う。明示的に NULL にする操作は許可する。
ALTER TABLE public.private_users ALTER COLUMN postcode DROP NOT NULL;

CREATE FUNCTION public.ignore_profile_postcode()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.postcode := NULL;
  ELSE
    NEW.postcode := OLD.postcode;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.ignore_profile_postcode() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER ignore_profile_postcode
  BEFORE INSERT OR UPDATE OF postcode ON public.private_users
  FOR EACH ROW WHEN (NEW.postcode IS NOT NULL)
  EXECUTE FUNCTION public.ignore_profile_postcode();
