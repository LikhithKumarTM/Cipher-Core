// =========================================================
// AUTH STORAGE
// =========================================================


// =========================================================
// SAVE TOKEN
// =========================================================

export const saveToken = (token) => {

  if (!token) {

    console.error(
      "SAVE TOKEN ERROR: Token is empty"
    );

    return false;
  }


  // Keep both keys synchronized
  localStorage.setItem(
    "token",
    token
  );

  localStorage.setItem(
    "access_token",
    token
  );


  console.log(
    "JWT TOKEN SAVED SUCCESSFULLY"
  );


  return true;
};


// =========================================================
// GET TOKEN
// =========================================================

export const getToken = () => {

  return (
    localStorage.getItem("token") ||
    localStorage.getItem("access_token")
  );
};


// =========================================================
// REMOVE TOKEN
// =========================================================

export const removeToken = () => {

  localStorage.removeItem(
    "token"
  );

  localStorage.removeItem(
    "access_token"
  );
};


// =========================================================
// SAVE USER
// =========================================================

export const saveUser = (user) => {

  if (!user) {

    console.error(
      "SAVE USER ERROR: User is empty"
    );

    return false;
  }


  localStorage.setItem(
    "user",
    JSON.stringify(user)
  );


  // -------------------------------------------------------
  // Compatibility
  // -------------------------------------------------------

  if (user.email) {

    localStorage.setItem(
      "user_email",
      user.email
    );

  }


  if (user.full_name) {

    localStorage.setItem(
      "user_name",
      user.full_name
    );

  }


  return true;
};


// =========================================================
// GET USER
// =========================================================

export const getUser = () => {

  const user =
    localStorage.getItem("user");


  if (!user) {
    return null;
  }


  try {

    return JSON.parse(user);

  } catch (error) {

    console.error(
      "GET USER ERROR:",
      error
    );

    return null;
  }
};


// =========================================================
// GET USER EMAIL
// =========================================================

export const getUserEmail = () => {

  const user =
    getUser();


  if (user?.email) {

    return user.email;

  }


  return (
    localStorage.getItem(
      "user_email"
    ) || ""
  );
};


// =========================================================
// GET USER NAME
// =========================================================

export const getUserName = () => {

  const user =
    getUser();


  if (user?.full_name) {

    return user.full_name;

  }


  return (
    localStorage.getItem(
      "user_name"
    ) || "User"
  );
};


// =========================================================
// CHECK LOGIN
// =========================================================

export const isLoggedIn = () => {

  return !!getToken();

};


// =========================================================
// LOGOUT
// =========================================================

export const logout = () => {

  // JWT
  localStorage.removeItem(
    "token"
  );

  localStorage.removeItem(
    "access_token"
  );


  // User
  localStorage.removeItem(
    "user"
  );

  localStorage.removeItem(
    "user_email"
  );

  localStorage.removeItem(
    "user_name"
  );


  // Session
  sessionStorage.removeItem(
    "reset_token"
  );


  console.log(
    "USER LOGGED OUT"
  );

};