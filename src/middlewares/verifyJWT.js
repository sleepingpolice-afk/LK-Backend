import jwt from 'jsonwebtoken'; // <-- 1. Changed to import

const ACCESS_TOKEN_SECRET = process.env.ACCESS_TOKEN_SECRET; 

const verifyJWT = (req, res, next) => {
  const authHeader = req.headers.authorization || req.headers.Authorization; 
  
  if (!authHeader?.startsWith('Bearer ')) return res.sendStatus(401);

  const token = authHeader.split(' ')[1];

  jwt.verify(token, ACCESS_TOKEN_SECRET, (err, decoded) => {
    if (err) return res.sendStatus(403);
    
    req.user = decoded; 
    next();
  });
};

export default verifyJWT;