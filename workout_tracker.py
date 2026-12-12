import cv2
import mediapipe as mp
import numpy as np


def calculate_angle(a, b, c):
    """Calculate angle (0-180 deg) at middle joint b between points a and c."""
    a = np.array(a, dtype=np.float32)
    b = np.array(b, dtype=np.float32)
    c = np.array(c, dtype=np.float32)

    ba = a - b
    bc = c - b

    norm_ba = np.linalg.norm(ba)
    norm_bc = np.linalg.norm(bc)
    if norm_ba == 0 or norm_bc == 0:
        return 180.0

    cosine_angle = np.dot(ba, bc) / (norm_ba * norm_bc)
    cosine_angle = np.clip(cosine_angle, -1.0, 1.0)
    return float(np.degrees(np.arccos(cosine_angle)))


class WorkoutTracker:
    def __init__(self, exercise="pushup", strict_mode=True):
        self.exercise = exercise  # "pushup" or "squat"
        self.strict_mode = strict_mode
        self.reps = 0
        self.stage = "UP"  # "UP" or "DOWN"
        self.reached_bottom = False
        self.progress_pct = 0
        self.status_msg = "READY"

        self.mp_pose = mp.solutions.pose
        self.mp_drawing = mp.solutions.drawing_utils
        self.pose = self.mp_pose.Pose(
            static_image_mode=False,
            model_complexity=1,
            smooth_landmarks=True,
            min_detection_confidence=0.6,
            min_tracking_confidence=0.6,
        )

    def _get_point(self, landmarks, idx, width, height):
        lm = landmarks[idx]
        return [lm.x * width, lm.y * height], lm.visibility

    def _pick_better_side(self, landmarks, left_ids, right_ids, width, height):
        l_pts = [self._get_point(landmarks, i, width, height) for i in left_ids]
        r_pts = [self._get_point(landmarks, i, width, height) for i in right_ids]

        l_vis = min(p[1] for p in l_pts)
        r_vis = min(p[1] for p in r_pts)

        if l_vis >= r_vis:
            return [p[0] for p in l_pts], l_vis
        return [p[0] for p in r_pts], r_vis

    def process_frame(self, frame):
        h, w, _ = frame.shape
        rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        rgb.flags.writeable = False
        results = self.pose.process(rgb)
        rgb.flags.writeable = True

        angle = None

        if not results.pose_landmarks:
            self.status_msg = "BODY NOT DETECTED - STEP BACK"
            self.progress_pct = 0
            return frame, angle

        lm = results.pose_landmarks.landmark

        if self.exercise == "pushup":
            pts, vis = self._pick_better_side(lm, [11, 13, 15], [12, 14, 16], w, h)
            if vis < 0.55:
                self.status_msg = "SHOW SHOULDER, ELBOW & WRIST CLEARLY"
                return frame, None

            shoulder, elbow, wrist = pts
            angle = calculate_angle(shoulder, elbow, wrist)

            down_thresh = 85.0 if self.strict_mode else 100.0
            up_thresh = 162.0 if self.strict_mode else 150.0

            raw_pct = np.interp(angle, [down_thresh, 165.0], [100, 0])
            self.progress_pct = int(np.clip(raw_pct, 0, 100))

            if angle <= down_thresh:
                self.stage = "DOWN"
                self.reached_bottom = True
                self.status_msg = "GOOD DEPTH - PUSH UP"
            elif angle >= up_thresh and self.reached_bottom:
                self.reps += 1
                self.stage = "UP"
                self.reached_bottom = False
                self.status_msg = "REP COUNTED!"
            else:
                if self.stage == "UP":
                    self.status_msg = "GO LOWER FOR FULL REP"
                else:
                    self.status_msg = "EXTEND ARMS TO FINISH REP"

        elif self.exercise == "squat":
            pts, vis = self._pick_better_side(lm, [23, 25, 27], [24, 26, 28], w, h)
            if vis < 0.55:
                self.status_msg = "SHOW HIP, KNEE & ANKLE CLEARLY"
                return frame, None

            hip, knee, ankle = pts
            angle = calculate_angle(hip, knee, ankle)

            down_thresh = 90.0 if self.strict_mode else 105.0
            up_thresh = 165.0 if self.strict_mode else 155.0

            raw_pct = np.interp(angle, [down_thresh, 168.0], [100, 0])
            self.progress_pct = int(np.clip(raw_pct, 0, 100))

            if angle <= down_thresh:
                self.stage = "DOWN"
                self.reached_bottom = True
                self.status_msg = "GOOD SQUAT - DRIVE UP"
            elif angle >= up_thresh and self.reached_bottom:
                self.reps += 1
                self.stage = "UP"
                self.reached_bottom = False
                self.status_msg = "REP COUNTED!"
            else:
                if self.stage == "UP":
                    self.status_msg = "SQUAT LOWER"
                else:
                    self.status_msg = "STAND UP FULLY"

        self.mp_drawing.draw_landmarks(
            frame,
            results.pose_landmarks,
            self.mp_pose.POSE_CONNECTIONS,
        )
        return frame, angle

    def close(self):
        self.pose.close()


def main():
    cap = cv2.VideoCapture(0)
    if not cap.isOpened():
        print("Camera could not be opened.")
        return

    tracker = WorkoutTracker(exercise="pushup", strict_mode=True)

    while True:
        ret, frame = cap.read()
        if not ret:
            break

        frame = cv2.flip(frame, 1)
        frame, angle = tracker.process_frame(frame)

        cv2.rectangle(frame, (15, 15), (430, 165), (20, 20, 20), -1)
        cv2.putText(
            frame,
            f"REPS: {tracker.reps} | EX: {tracker.exercise.upper()}",
            (25, 50),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.8,
            (0, 255, 180),
            2,
        )
        angle_text = f"{angle:.1f} deg" if angle is not None else "--"
        cv2.putText(
            frame,
            f"ANGLE: {angle_text} | PROGRESS: {tracker.progress_pct}%",
            (25, 88),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.65,
            (255, 255, 255),
            2,
        )
        mode_text = "STRICT" if tracker.strict_mode else "NORMAL"
        cv2.putText(
            frame,
            f"[{mode_text}] {tracker.status_msg}",
            (25, 128),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.6,
            (0, 215, 255),
            2,
        )

        cv2.imshow("KurdFit Pose Tracker", frame)

        key = cv2.waitKey(1) & 0xFF
        if key == ord("q"):
            break
        elif key == ord("p"):
            tracker.exercise = "pushup"
            tracker.stage = "UP"
            tracker.reached_bottom = False
        elif key == ord("s"):
            tracker.exercise = "squat"
            tracker.stage = "UP"
            tracker.reached_bottom = False
        elif key == ord("t"):
            tracker.strict_mode = not tracker.strict_mode
        elif key == ord("r"):
            tracker.reps = 0
            tracker.stage = "UP"
            tracker.reached_bottom = False

    tracker.close()
    cap.release()
    cv2.destroyAllWindows()


if __name__ == "__main__":
    main()
