# Manual checks

Checks only a person can do. Never mark one verified without evidence.

## Unverified

### Home page speed on a phone (plan 55)

- **Check:** the home page stays quick with a large review log. Only Node has been timed.
- **Steps:** on a phone, import a backup with a few hundred started cards and a few thousand reviews, finish the day's session, then open the home page.
- **Expected:** the progress counts and streak appear without a noticeable wait.

### Choosing the same file again after a failed import (plan 56)

- **Check:** a real file dialog imports the same file a second time. Tests can only check that the file box is emptied.
- **Steps:** on Settings, import a file that is not JSON. Correct it on disk, then pick the same file again.
- **Expected:** it imports, and "Progress imported" shows.
