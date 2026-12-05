import jwt from 'jsonwebtoken'

// user authentication middleware
const authUser = async (req, res, next) => {
    const { token } = req.headers
    if (!token) {
        return res.json({ success: false, message: 'Not Authorized Login Again' })
    }
    try {
        const token_decode = jwt.verify(token, process.env.JWT_SECRET)
        if (!token_decode?.id || token_decode?.purpose) {
            return res.status(401).json({ success: false, message: 'Not Authorized Login Again' })
        }

        // Ensure req.body is defined before assigning to it and expose req.userId
        if (!req.body) req.body = {}

        req.userId = token_decode.id
        req.body.userId = token_decode.id
        next()
    } catch (error) {
        console.log(error)
        res.json({ success: false, message: error.message })
    }
}

export default authUser
