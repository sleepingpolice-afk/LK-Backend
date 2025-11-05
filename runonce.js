const fs = require('fs');
const path = require('path');
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt'); // <-- 1. IMPORT BCRYPT
const prisma = new PrismaClient();

// Adjust this path to wherever your data.json is
const DATA_PATH = path.join(__dirname, 'data.json'); 

async function main() {
  console.log('Reading old data.json...');
  
  let oldUsers = [];
  try {
    const raw = fs.readFileSync(DATA_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    oldUsers = parsed.users || [];
  } catch (err) {
    console.error(`Failed to read ${DATA_PATH}. Is the path correct?`, err);
    return; // Stop if we can't read the file
  }

  console.log(`Found ${oldUsers.length} users to migrate...`);
  const saltRounds = 10; // For hashing new passwords

  for (const oldUser of oldUsers) {
    console.log(`Migrating user: ${oldUser.email}`);
    
    try {
      // --- 2. NEW LOGIC ---
      // Check if password is plain text or already hashed
      let passwordHash;
      if (oldUser.password && (oldUser.password.startsWith('$2b$') || oldUser.password.startsWith('$2a$'))) {
        // It's already a bcrypt hash, use it directly
        passwordHash = oldUser.password;
      } else {
        // It's plaintext (like "demo123"), so we MUST hash it.
        console.warn(`Hashing plaintext password for ${oldUser.email}...`);
        passwordHash = await bcrypt.hash(oldUser.password, saltRounds);
      }
      // --- END NEW LOGIC ---

      await prisma.$transaction(async (tx) => {
        
        // 3. Create the User
        const newUser = await tx.user.create({
          data: {
            email: oldUser.email,
            password_hash: passwordHash, // <-- 4. USE THE SAFE HASH
            emailVerified: oldUser.verified || false, 
          },
        });

        // 5. Create the UserProfile
        await tx.userProfile.create({
          data: {
            userId: newUser.id, // Use the new ID
            username: oldUser.name, // Map 'name' from JSON to 'username'
          },
        });

        // 6. Create the Email Verification Token (if it exists)
        if (oldUser.verificationToken) {
          await tx.emailVerificationToken.create({
            data: {
              userId: newUser.id,
              token: oldUser.verificationToken,
              // Give it a 1-hour expiry from now
              expiresAt: new Date(Date.now() + 3600 * 1000), 
              isUsed: oldUser.verified || false, // If verified, the token is 'used'
            },
          });
        }
      });
      console.log(`✅ Successfully migrated ${oldUser.email}`);
    } catch (error) {
      // This will catch duplicate email errors and other issues
      console.error(`❌ Failed to migrate ${oldUser.email}: ${error.message}`);
    }
  }

  console.log('\nMigration complete.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });