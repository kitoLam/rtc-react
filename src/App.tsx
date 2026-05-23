import "./App.css";
import Call from "./components/Call";

function App() {
  // const handleClick = () => {
  //   window.location.href = "http://localhost:5000/api/v1/auth/google?state=123";
  // };
  // const handleLogin = () => {
  //   const username = "cnv@gmail.com";
  //   const password = "12345678";
  //   const body = {
  //     email: username,
  //     password,
  //   };
  //   fetch("https://eyewear-backend.xyz/api/v1/auth/login", {
  //     method: "POST",
  //     headers: {
  //       "content-type": "application/json",
  //       'x-device-id': "1234"
  //     },
  //     body: JSON.stringify(body),
  //     credentials: "include",
  //   }).then(res => res.json())
  //   .then(data => {
  //     console.log(data);
  //   });
  // };

  // const callRefreshToken = () => {
  //   fetch("https://eyewear-backend.xyz/api/v1/auth/refresh-token", {
  //     method: "POST",
  //     headers: {
  //       'x-device-id': "1234"
  //     },
  //     credentials: "include"
  //   }).then(res => res.json())
  //   .then(data => {
  //     console.log(data);
  //   });
  // }
  return (
    <div>
      <Call/>
      {/* <button onClick={handleClick}>Go to GG oauth</button>
      <button onClick={handleLogin}>Test Login</button>
      <button onClick={callRefreshToken}>Test Call Refresh Token</button> */}
    </div>
  );
}

export default App;
