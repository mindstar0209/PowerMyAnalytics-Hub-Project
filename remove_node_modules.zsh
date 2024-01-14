#!/bin/zsh
script_dir="$(cd "$(dirname "$0")" && pwd)"
echo "The script is located in: $script_dir"

function delete_node_modules {
    find "$1" -name 'node_modules' -type d -prune -exec echo "Deleting {}" \; -exec rm -rf '{}' +
    echo "node_modules deleted in $1."
}

function install_dependencies {
    find "$1" -name 'package.json' -not -path '*/node_modules/*' -execdir sh -c 'if [ -f package.json ]; then npm i --legacy-peer-deps; fi' \;
    echo "Dependencies installed in $1."
}

function delete_package_locks {
    find "$1" -name 'package-lock.json' -type f -exec echo "Deleting {}" \; -exec rm '{}' +
    echo "package-lock.json files deleted in $1."
}

function list_directories {
    find "$script_dir" -name 'package.json' -not -path '*/node_modules/*' -exec dirname {} \; | sort -u
}

function selective_operation {
    echo "Select a directory:"
    dirs=($(list_directories))
    select dir_choice in "${dirs[@]}"; do
        [ -n "$dir_choice" ] && break
        echo "Invalid selection. Please try again."
    done

    echo "You selected: $dir_choice"
    echo "Choose operation for $dir_choice:"
    echo "1. Delete node_modules"
    echo "2. Install dependencies"
    echo "3. Delete node_modules and then install dependencies"
    read operation

    case $operation in
        1) delete_node_modules "$dir_choice" ;;
        2) install_dependencies "$dir_choice" ;;
        3) delete_node_modules "$dir_choice"
            install_dependencies "$dir_choice" ;;
        *) echo "Invalid option. Exiting." ;;
    esac
}

echo "Choose an option:"
echo "1. Install all modules for each package.json file in every folder and subfolder."
echo "2. Remove all node_modules directories in this dir and all subdirs."
echo "3. Perform operation (remove/install) on a specific directory from a list."
echo "4. Remove all node_modules directories and reinstall dependencies."
echo "5. Remove all package-lock.json files in all folders and subfolders."
read choice

start_time=$(date +%s)

case $choice in
    1) install_dependencies "$script_dir" ;;
    2) delete_node_modules "$script_dir" ;;
    3) selective_operation ;;
    4) delete_node_modules "$script_dir"
        install_dependencies "$script_dir" ;;
    5) delete_package_locks "$script_dir" ;;
    *) echo "Invalid option. Exiting." ;;
esac

end_time=$(date +%s)
elapsed_time=$((end_time - start_time))
echo "Execution time: $elapsed_time seconds"
