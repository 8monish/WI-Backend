import bcrypt from 'bcrypt';
const password = 'myPassword123';
async function hashPassword(password) {
  const password = "myPassword123";
  const saltRounds = 10;

  const hashedPassword = await bcrypt.hash(password, saltRounds);
  console.log('Hashed Password:', hashedPassword);
  console.log('Salt Rounds:', saltRounds);

  const isMatch = await bcrypt.compare(password, hashedPassword);
    console.log('Password Match:', isMatch);

    const isMatchWrong = await bcrypt.compare('wrongPassword', hashedPassword);
    console.log('Wrong Password Match:', isMatchWrong);

}

hashPassword(password);