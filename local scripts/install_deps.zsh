#!/bin/zsh

# Add the directory names to the list
dirs=("/Users/assaf/PMA/pma/" "/Users/assaf/PMA/pma/packages" "/Users/assaf/PMA/pma/packages/functions" "/Users/assaf/PMA/pma/packages/functions-v4" "/Users/assaf/PMA/pma/packages/shared" "/Users/assaf/PMA/pma/packages/sheets" "/Users/assaf/PMA/pma/packages/website" )

for dir in "${dirs[@]}"; do
  echo "Installing dependencies in $dir"
  cd "$dir" || exit
  npm install
  cd ..
done