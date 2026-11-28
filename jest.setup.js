// The real AsyncStorage needs the phone's native module; tests use the library's in-memory mock.
jest.mock("@react-native-async-storage/async-storage", () => require("@react-native-async-storage/async-storage/jest/async-storage-mock"));
