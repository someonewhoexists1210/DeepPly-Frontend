rows = int(input("Enter the number of rows: "))
columns = int(input("Enter the number of columns: "))

array = []

for i in range(rows):
    row = []
    for j in range(columns):
        value = int(input(f"Enter value for element [{i}][{j}]: "))
        row.append(value)
    array.append(row)

print("The entered array is:")
for row in array:
    print(row)