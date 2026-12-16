-- Disposable Supabase parity check only. No deployment DDL, identifiers or network.
BEGIN;
SET LOCAL search_path TO pg_temp,pg_catalog;
CREATE TEMP TABLE class_slot(
  slot int PRIMARY KEY, room text NOT NULL, starts timestamptz NOT NULL
);
CREATE TEMP TABLE attendance(
  member_id int NOT NULL, original int NOT NULL REFERENCES class_slot,
  slot int NOT NULL REFERENCES class_slot, cycle_start timestamptz NOT NULL,
  seat int NOT NULL CHECK (seat BETWEEN 1 AND 8), trial boolean NOT NULL,
  state text NOT NULL CHECK (state IN ('booked','missed','moved','done')),
  PRIMARY KEY (member_id,original), UNIQUE(slot,seat), UNIQUE(member_id,slot)
);
CREATE TEMP TABLE consent(member_id int PRIMARY KEY, active boolean NOT NULL);
CREATE TEMP TABLE credit(member_id int, original int, delta int NOT NULL CHECK (delta=-1),
  PRIMARY KEY(member_id,original));
CREATE TEMP TABLE feedback(member_id int, slot int, kind text, PRIMARY KEY(member_id,slot,kind));
CREATE TEMP VIEW eligible_drafts AS SELECT f.* FROM feedback f JOIN consent c USING(member_id) WHERE c.active;

CREATE FUNCTION pg_temp.move_seat(person int, original_id int, dest int, approved boolean, compatible boolean, at_time timestamptz)
RETURNS text LANGUAGE plpgsql AS $$
DECLARE ticket attendance%ROWTYPE; src class_slot%ROWTYPE; target class_slot%ROWTYPE; available int;
BEGIN
  SELECT * INTO ticket FROM attendance WHERE member_id=person AND original=original_id FOR UPDATE;
  IF NOT FOUND OR ticket.state <> 'missed' OR ticket.trial OR ticket.slot<>ticket.original
    OR approved IS NOT TRUE OR compatible IS NOT TRUE THEN RETURN 'ineligible'; END IF;
  SELECT * INTO src FROM class_slot WHERE slot=original_id;
  SELECT * INTO target FROM class_slot WHERE slot=dest FOR UPDATE;
  IF NOT FOUND OR src.room=target.room OR at_time IS NULL OR at_time<src.starts+interval '1 hour'
    OR target.starts<=at_time OR target.starts>=ticket.cycle_start+interval '672 hours'
    OR target.starts<ticket.cycle_start THEN RETURN 'outside'; END IF;
  IF EXISTS (SELECT FROM attendance WHERE member_id=person AND slot=dest) THEN RETURN 'ineligible'; END IF;
  SELECT min(i) INTO available FROM generate_series(1,8) i
    WHERE NOT EXISTS (SELECT FROM attendance WHERE slot=dest AND seat=i);
  IF available IS NULL THEN RETURN 'waitlisted'; END IF;
  UPDATE attendance SET slot=dest, seat=available, state='moved' WHERE member_id=person AND original=original_id;
  RETURN 'moved';
END $$;

CREATE FUNCTION pg_temp.complete_class(person int, attended int, at_time timestamptz)
RETURNS boolean LANGUAGE plpgsql AS $$
DECLARE ticket attendance%ROWTYPE;
BEGIN
  SELECT * INTO ticket FROM attendance WHERE member_id=person AND slot=attended FOR UPDATE;
  IF NOT FOUND OR ticket.state NOT IN ('moved','booked') OR at_time IS NULL OR
    at_time<(SELECT starts+interval '1 hour' FROM class_slot WHERE slot=attended) THEN RETURN false; END IF;
  UPDATE attendance SET state='done' WHERE member_id=person AND slot=attended;
  IF NOT ticket.trial THEN INSERT INTO credit VALUES(person,ticket.original,-1); END IF;
  IF EXISTS (SELECT FROM consent WHERE member_id=person AND active) THEN
    INSERT INTO feedback VALUES(person, attended, 'pace') ON CONFLICT DO NOTHING;
  END IF;
  RETURN true;
END $$;

INSERT INTO class_slot VALUES (1,'A','2027-01-05 00:00Z'),(2,'B','2027-01-07 07:00Z'),
  (3,'C','2027-02-02 00:00Z'),(4,'D','2027-01-15 19:30Z');
INSERT INTO attendance VALUES (1,1,1,'2027-01-05 00:00Z',1,false,'missed'),
  (2,1,1,'2027-01-05 00:00Z',2,true,'missed');
INSERT INTO attendance SELECT i,2,2,'2027-01-07 07:00Z',i-2,i=3,'booked' FROM generate_series(3,10) i;
INSERT INTO consent VALUES(1,true),(3,false);

DO $$
DECLARE t timestamptz := '2027-01-06 08:00Z'; finished timestamptz := '2027-01-07 08:00Z';
BEGIN
  IF pg_temp.move_seat(1,1,4,false,true,t)<>'ineligible'
    OR pg_temp.move_seat(1,1,4,true,false,t)<>'ineligible'
    OR pg_temp.move_seat(2,1,4,true,true,t)<>'ineligible'
    OR pg_temp.move_seat(1,1,3,true,true,t)<>'outside'
    OR pg_temp.move_seat(1,1,2,true,true,t)<>'waitlisted'
    THEN RAISE EXCEPTION 'Eligibility, cycle or capacity check failed'; END IF;
  DELETE FROM attendance WHERE member_id=10;
  IF pg_temp.move_seat(1,1,2,true,true,t)<>'moved' THEN RAISE EXCEPTION 'No reassignment'; END IF;
  IF pg_temp.move_seat(1,1,4,true,true,t)<>'ineligible' OR (SELECT count(*) FROM attendance WHERE slot=2)<>8
    OR pg_temp.complete_class(1,2,t) THEN RAISE EXCEPTION 'Retry, capacity or early finish'; END IF;
  IF NOT pg_temp.complete_class(1,2,finished) THEN RAISE EXCEPTION 'Attendance failed'; END IF;
  IF pg_temp.complete_class(1,2,finished) THEN RAISE EXCEPTION 'Duplicate charge'; END IF;
  IF NOT pg_temp.complete_class(3,2,finished) THEN RAISE EXCEPTION 'Trial attendance failed'; END IF;
  IF (SELECT count(*) FROM credit)<>1 OR NOT EXISTS (SELECT FROM credit WHERE member_id=1 AND original=1 AND delta=-1)
    OR (SELECT count(*) FROM feedback)<>1 OR (SELECT count(*) FROM eligible_drafts)<>1
    THEN RAISE EXCEPTION 'Credit or feedback mismatch'; END IF;
  UPDATE consent SET active=false WHERE member_id=1;
  IF EXISTS (SELECT FROM eligible_drafts) THEN RAISE EXCEPTION 'Opt-out ignored'; END IF;
END $$;
ROLLBACK;
