import jwt from "jsonwebtoken";

/**
 * Authorizes either an authenticated Epione user JWT OR a room-scoped consultation invite JWT.
 */
const authConsultAccess = (req, res, next) => {
  const token = req.headers.token;
  const invite = req.headers.invite || req.query.invite;

  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      if (decoded?.id && !decoded?.purpose) {
        if (!req.body) req.body = {};
        req.userId = decoded.id;
        req.body.userId = decoded.id;
        return next();
      }
    } catch {
      // Fall through to invite token check if present
    }
  }

  if (invite) {
    try {
      const decoded = jwt.verify(invite, process.env.JWT_SECRET);
      if (
        decoded.purpose === "consult-invite" &&
        decoded.appointmentId === req.params.id
      ) {
        req.inviteAccess = {
          appointmentId: decoded.appointmentId,
          role: "user-invite",
        };
        return next();
      }
    } catch (err) {
      return res
        .status(401)
        .json({ success: false, message: "Consultation invite link expired or invalid" });
    }
  }

  return res
    .status(401)
    .json({ success: false, message: "Not Authorized Login Again" });
};

export default authConsultAccess;
