import { buildJwtInitScript, findFieldRef, findSubmitRef } from './auth.js';

function test() {
  const tokenScript = buildJwtInitScript('my-jwt-token');
  console.log("JWT Script:", tokenScript);
  if (tokenScript !== "window.localStorage.setItem('token', 'my-jwt-token');") {
    throw new Error("JWT script generation mismatch");
  }

  const mockSnapshot = {
    role: 'Root',
    children: [
      { role: 'textbox', name: 'Username/Email', ref: 'username-ref-123' },
      { role: 'password', name: 'Password', ref: 'password-ref-456' },
      { role: 'button', name: 'Sign in to account', ref: 'submit-ref-789' }
    ]
  };

  const usernameRef = findFieldRef(mockSnapshot, 'username');
  console.log("Username Ref found:", usernameRef);
  if (usernameRef !== 'username-ref-123') throw new Error("Username ref mismatch");

  const passwordRef = findFieldRef(mockSnapshot, 'password');
  console.log("Password Ref found:", passwordRef);
  if (passwordRef !== 'password-ref-456') throw new Error("Password ref mismatch");

  const submitRef = findSubmitRef(mockSnapshot);
  console.log("Submit Ref found:", submitRef);
  if (submitRef !== 'submit-ref-789') throw new Error("Submit ref mismatch");

  console.log("All auth utils tests passed successfully!");
}

test();
