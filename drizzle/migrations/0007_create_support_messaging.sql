CREATE TABLE public.support_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  subject text NOT NULL DEFAULT 'General support' CHECK (char_length(subject) BETWEEN 1 AND 120),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  last_message_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.support_conversations TO authenticated;
GRANT ALL ON public.support_conversations TO service_role;
ALTER TABLE public.support_conversations ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.support_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.support_conversations(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 2000),
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.support_messages TO authenticated;
GRANT ALL ON public.support_messages TO service_role;
ALTER TABLE public.support_messages ENABLE ROW LEVEL SECURITY;

CREATE INDEX support_conversations_last_message_idx ON public.support_conversations (last_message_at DESC NULLS LAST, created_at DESC);
CREATE INDEX support_messages_conversation_created_idx ON public.support_messages (conversation_id, created_at);
CREATE INDEX support_messages_unread_idx ON public.support_messages (conversation_id, sender_id) WHERE read_at IS NULL;

CREATE OR REPLACE FUNCTION public.get_or_create_support_conversation(_subject text DEFAULT 'General support')
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_id uuid;
  v_subject text := btrim(coalesce(_subject, ''));
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Please sign in to contact support';
  END IF;
  IF v_subject = '' THEN
    v_subject := 'General support';
  END IF;
  IF char_length(v_subject) > 120 THEN
    RAISE EXCEPTION 'Subject must be 120 characters or less';
  END IF;
  SELECT id INTO v_id FROM public.support_conversations WHERE user_id = v_uid;
  IF v_id IS NOT NULL THEN
    RETURN v_id;
  END IF;
  INSERT INTO public.support_conversations (user_id, subject)
  VALUES (v_uid, v_subject)
  ON CONFLICT (user_id) DO UPDATE SET updated_at = public.support_conversations.updated_at
  RETURNING id INTO v_id;
  RETURN v_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.send_support_message(_conversation_id uuid, _body text)
RETURNS public.support_messages
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_conversation public.support_conversations%ROWTYPE;
  v_message public.support_messages%ROWTYPE;
  v_body text := btrim(coalesce(_body, ''));
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Please sign in to send a message';
  END IF;
  IF v_body = '' OR char_length(v_body) > 2000 THEN
    RAISE EXCEPTION 'Message must be between 1 and 2,000 characters';
  END IF;
  SELECT * INTO v_conversation
  FROM public.support_conversations
  WHERE id = _conversation_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Support conversation not found';
  END IF;
  IF v_conversation.user_id <> v_uid AND NOT public.has_role(v_uid, 'admin') THEN
    RAISE EXCEPTION 'You do not have access to this conversation';
  END IF;
  INSERT INTO public.support_messages (conversation_id, sender_id, body)
  VALUES (_conversation_id, v_uid, v_body)
  RETURNING * INTO v_message;
  UPDATE public.support_conversations
  SET last_message_at = v_message.created_at,
      updated_at = now(),
      status = CASE WHEN user_id = v_uid THEN 'open' ELSE status END
  WHERE id = _conversation_id;
  RETURN v_message;
END;
$$;

CREATE OR REPLACE FUNCTION public.mark_support_messages_read(_conversation_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_conversation public.support_conversations%ROWTYPE;
  v_count integer;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Please sign in to read support messages';
  END IF;
  SELECT * INTO v_conversation FROM public.support_conversations WHERE id = _conversation_id;
  IF NOT FOUND OR (v_conversation.user_id <> v_uid AND NOT public.has_role(v_uid, 'admin')) THEN
    RAISE EXCEPTION 'You do not have access to this conversation';
  END IF;
  UPDATE public.support_messages
  SET read_at = now()
  WHERE conversation_id = _conversation_id
    AND sender_id <> v_uid
    AND read_at IS NULL;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_set_support_status(_conversation_id uuid, _status text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Admins only';
  END IF;
  IF _status NOT IN ('open', 'closed') THEN
    RAISE EXCEPTION 'Invalid conversation status';
  END IF;
  UPDATE public.support_conversations
  SET status = _status, updated_at = now()
  WHERE id = _conversation_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Support conversation not found';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.get_or_create_support_conversation(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.send_support_message(uuid, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.mark_support_messages_read(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_set_support_status(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_or_create_support_conversation(text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.send_support_message(uuid, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.mark_support_messages_read(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.admin_set_support_status(uuid, text) TO authenticated, service_role;

CREATE POLICY "Players read own support conversation"
ON public.support_conversations FOR SELECT TO authenticated
USING (auth.uid() = user_id);
CREATE POLICY "Admins read all support conversations"
ON public.support_conversations FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Participants read support messages"
ON public.support_messages FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.support_conversations c
    WHERE c.id = conversation_id
      AND (c.user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'))
  )
);

UPDATE public.site_settings
SET whatsapp_url = 'https://wa.me/8801980276132', updated_at = now()
WHERE id = 1;