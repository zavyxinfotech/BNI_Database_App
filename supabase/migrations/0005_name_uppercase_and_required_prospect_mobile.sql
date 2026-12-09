-- Migration: 0005_name_uppercase_and_required_prospect_mobile.sql
-- Normalize member/prospect names to UPPERCASE and enforce mandatory prospect mobile numbers.

CREATE OR REPLACE FUNCTION public.normalize_profile_name()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.full_name := upper(regexp_replace(trim(NEW.full_name), '\s+', ' ', 'g'));
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_normalize_profile_name ON public.profiles;
CREATE TRIGGER trg_normalize_profile_name
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.normalize_profile_name();

CREATE OR REPLACE FUNCTION public.validate_and_normalize_prospect()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  mobile_digits TEXT;
BEGIN
  NEW.prospect_name := upper(regexp_replace(trim(NEW.prospect_name), '\s+', ' ', 'g'));
  mobile_digits := regexp_replace(coalesce(NEW.mobile, ''), '\D', '', 'g');

  IF char_length(mobile_digits) < 8 OR char_length(mobile_digits) > 15 THEN
    RAISE EXCEPTION 'Valid prospect mobile number (8-15 digits) is required';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validate_and_normalize_prospect ON public.prospects;
CREATE TRIGGER trg_validate_and_normalize_prospect
  BEFORE INSERT OR UPDATE ON public.prospects
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_and_normalize_prospect();
